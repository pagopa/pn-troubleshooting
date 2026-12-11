#!/usr/bin/env python3
"""List IAM access keys older than N days; with --apply, deactivate (not delete) them."""

from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import ClientError

OUTPUT_DIRECTORY = Path(__file__).resolve().parent / "output"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Elenca gli utenti IAM con access key più vecchie di N giorni e, "
            "con --apply, le disattiva (stato Inactive, senza eliminarle)."
        ),
        epilog=(
            "È obbligatorio scegliere una modalità: --analysis esegue solo "
            "letture; --apply disattiva le chiavi Active trovate."
        ),
    )
    parser.add_argument("--profile", required=True, help="Profilo AWS locale.")
    parser.add_argument(
        "--days", type=int, default=90, help="Età minima in giorni (default: 90)."
    )
    parser.add_argument(
        "--only-active",
        action="store_true",
        help="Considera solo le access key con stato Active.",
    )
    parser.add_argument(
        "--exclude-user",
        action="append",
        default=[],
        metavar="USER",
        help="Utente da non disattivare (ripetibile). Resta nell'elenco e nel "
        "messaggio Slack.",
    )
    parser.add_argument(
        "--skip-used-within-days",
        type=int,
        metavar="N",
        help="Non disattivare le chiavi usate negli ultimi N giorni.",
    )
    parser.add_argument(
        "--expected-account",
        help="Account ID atteso; lo script termina se il profilo punta altrove.",
    )
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--analysis", action="store_true", help="Nessuna scrittura.")
    mode.add_argument("--apply", action="store_true", help="Disattiva le chiavi.")
    return parser.parse_args()


def last_used(iam: Any, key_id: str) -> datetime | None:
    info = iam.get_access_key_last_used(AccessKeyId=key_id)["AccessKeyLastUsed"]
    return info.get("LastUsedDate")


def skip_reason(
    row: dict[str, Any], excluded: set[str], recent_days: int | None, now: datetime
) -> str | None:
    used = row.pop("_last_used_dt")
    if row["user"].lower() in excluded:
        return "utente escluso"
    if recent_days is not None and used and (now - used).days < recent_days:
        return f"usata negli ultimi {recent_days} giorni"
    return None


def build_slack_message(rows: list[dict[str, Any]], account: str, days: int) -> str:
    users = sorted({r["user"] for r in rows}, key=str.lower)
    if not users:
        return f"Nessuna access key più vecchia di {days} giorni nell'account pn-cicd ({account})."
    people = [u for u in users if "@" in u]
    technical = [u for u in users if "@" not in u]
    lines = [
        f":warning: *Rotazione access key IAM - account pn-cicd ({account})*",
        "",
        f"I seguenti utenti hanno una access key più vecchia di {days} giorni "
        "e devono *ruotare le chiavi* (creare una nuova access key, aggiornare "
        "i sistemi che la usano e poi eliminare quella vecchia):",
        "",
    ]
    lines += [f"• {u}" for u in people]
    if technical:
        lines += ["", "Utenze tecniche (da ruotare a cura dei referenti):"]
        lines += [f"• {u}" for u in technical]
    return "\n".join(lines)


def write_json(base: Path, report: dict[str, Any]) -> None:
    base.with_suffix(".json").write_text(json.dumps(report, indent=2), encoding="utf-8")


def main() -> int:
    args = parse_args()
    session = boto3.Session(profile_name=args.profile)
    account = session.client("sts").get_caller_identity()["Account"]
    if args.expected_account and args.expected_account != account:
        print(
            f"Account {account} diverso da quello atteso {args.expected_account}.",
            file=sys.stderr,
        )
        return 2
    mode = "APPLY" if args.apply else "ANALYSIS"
    iam = session.client("iam")
    now = datetime.now(timezone.utc)

    rows: list[dict[str, Any]] = []
    for page in iam.get_paginator("list_users").paginate():
        for user in page["Users"]:
            name = user["UserName"]
            for key in iam.list_access_keys(UserName=name)["AccessKeyMetadata"]:
                age = (now - key["CreateDate"]).days
                if age <= args.days or (args.only_active and key["Status"] != "Active"):
                    continue
                used = last_used(iam, key["AccessKeyId"])
                rows.append(
                    {
                        "user": name,
                        "access_key_id": key["AccessKeyId"],
                        "status": key["Status"],
                        "created": key["CreateDate"].strftime("%Y-%m-%d"),
                        "age_days": age,
                        "last_used": used.strftime("%Y-%m-%d") if used else "never",
                        "_last_used_dt": used,
                    }
                )
    rows.sort(key=lambda r: (-r["age_days"], r["user"].lower()))
    excluded = {u.lower() for u in args.exclude_user}
    for r in rows:
        r["skip_reason"] = skip_reason(r, excluded, args.skip_used_within_days, now)

    OUTPUT_DIRECTORY.mkdir(exist_ok=True)
    stamp = now.strftime("%Y%m%dT%H%M%S%fZ")
    base = OUTPUT_DIRECTORY / f"old-access-keys-{stamp}-{account}-{mode.lower()}"
    to_deactivate = [
        r for r in rows if r["status"] == "Active" and not r["skip_reason"]
    ]
    report: dict[str, Any] = {
        "mode": mode,
        "status": "ANALYSIS_COMPLETE" if mode == "ANALYSIS" else "PLANNED",
        "account": account,
        "profile": args.profile,
        "older_than_days": args.days,
        "only_active": args.only_active,
        "excluded_users": sorted(excluded),
        "skip_used_within_days": args.skip_used_within_days,
        "users_count": len({r["user"] for r in rows}),
        "keys_count": len(rows),
        "access_keys": rows,
        "keys_to_deactivate": len(to_deactivate),
    }
    write_json(base, report)

    if args.apply:
        deactivated: list[str] = []
        try:
            for r in to_deactivate:
                iam.update_access_key(
                    UserName=r["user"], AccessKeyId=r["access_key_id"], Status="Inactive"
                )
                r["status"] = "Inactive"
                deactivated.append(r["access_key_id"])
            report["status"] = "COMPLETED"
        except ClientError as error:
            report["status"] = "FAILED"
            report["error"] = str(error)
        report["deactivated_keys"] = deactivated
        write_json(base, report)
    with base.with_suffix(".csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "user", "access_key_id", "status", "created", "age_days",
                "last_used", "skip_reason",
            ],
        )
        writer.writeheader()
        writer.writerows(rows)

    message = build_slack_message(rows, account, args.days)
    base.with_suffix(".slack.txt").write_text(message + "\n", encoding="utf-8")

    print(
        f"[{mode}] Account {account}: access key più vecchie di {args.days} giorni",
        file=sys.stderr,
    )
    for r in rows:
        if r["access_key_id"] in report.get("deactivated_keys", []):
            action = "DISATTIVATA"
        elif r in to_deactivate:
            action = "verrebbe disattivata" if mode == "ANALYSIS" else "NON disattivata"
        elif r["skip_reason"]:
            action = f"saltata ({r['skip_reason']})"
        else:
            action = "già Inactive, nessuna azione"
        print(
            f"- {r['user']}  {r['access_key_id']}  creata {r['created']} "
            f"({r['age_days']}g)  ultimo uso: {r['last_used']}  -> {action}",
            file=sys.stderr,
        )
    print(
        f"\nTotale: {report['users_count']} utenti, {report['keys_count']} access key, "
        f"{len(to_deactivate)} Active da disattivare, "
        f"{len(report.get('deactivated_keys', []))} disattivate.\n"
        f"Report: {base.with_suffix('.json')}\nCSV: {base.with_suffix('.csv')}\n"
        f"Slack: {base.with_suffix('.slack.txt')}",
        file=sys.stderr,
    )
    print(message)
    return 1 if report["status"] == "FAILED" else 0


if __name__ == "__main__":
    sys.exit(main())

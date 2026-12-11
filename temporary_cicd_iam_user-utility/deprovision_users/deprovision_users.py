#!/usr/bin/env python3
"""Delete access keys and disable console access for the IAM users listed in a CSV."""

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

BASE_DIRECTORY = Path(__file__).resolve().parent
OUTPUT_DIRECTORY = BASE_DIRECTORY / "output"
USER_COLUMNS = ("user", "username", "user_name", "email")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Elimina le access key e disattiva l'accesso alla console "
            "(login profile) degli utenti IAM elencati in un CSV."
        ),
        epilog=(
            "È obbligatorio scegliere una modalità: --analysis mostra cosa "
            "verrebbe fatto senza scritture; --apply procede."
        ),
    )
    parser.add_argument("--profile", required=True, help="Profilo AWS locale.")
    parser.add_argument(
        "--input",
        required=True,
        help="Percorso del CSV, relativo alla cartella dello script (es. "
        "input/users.csv) oppure assoluto (colonna "
        "user/username/email, oppure una singola colonna senza intestazione).",
    )
    parser.add_argument(
        "--expected-account",
        help="Account ID atteso; lo script termina se il profilo punta altrove.",
    )
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--analysis", action="store_true", help="Nessuna scrittura.")
    mode.add_argument("--apply", action="store_true", help="Applica le modifiche.")
    return parser.parse_args()


def read_users(path: Path) -> list[str]:
    with path.open(newline="", encoding="utf-8-sig") as handle:
        rows = [row for row in csv.reader(handle) if row and any(c.strip() for c in row)]
    if not rows:
        raise SystemExit(f"Il file {path} è vuoto.")

    header = [cell.strip().lower() for cell in rows[0]]
    column = next((header.index(name) for name in USER_COLUMNS if name in header), None)
    if column is not None:
        values = [row[column] for row in rows[1:] if len(row) > column]
    else:
        values = [row[0] for row in rows]

    users: list[str] = []
    seen: set[str] = set()
    for value in (v.strip() for v in values):
        if value and value.lower() not in seen:
            seen.add(value.lower())
            users.append(value)
    return users


def list_iam_users(iam: Any) -> dict[str, str]:
    """Map lowercase user name -> actual IAM user name."""
    names: dict[str, str] = {}
    for page in iam.get_paginator("list_users").paginate():
        for user in page["Users"]:
            names[user["UserName"].lower()] = user["UserName"]
    return names


def has_login_profile(iam: Any, user_name: str) -> bool:
    try:
        iam.get_login_profile(UserName=user_name)
        return True
    except ClientError as error:
        if error.response["Error"]["Code"] == "NoSuchEntity":
            return False
        raise


def plan_user(iam: Any, user_name: str) -> dict[str, Any]:
    keys = iam.list_access_keys(UserName=user_name)["AccessKeyMetadata"]
    access_keys = [{"id": k["AccessKeyId"], "status": k["Status"]} for k in keys]
    console_access = has_login_profile(iam, user_name)
    actions = [f"delete access key {k['id']} ({k['status']})" for k in access_keys]
    if console_access:
        actions.append("delete login profile (disable console access)")
    return {
        "user": user_name,
        "access_keys": access_keys,
        "console_access": console_access,
        "actions": actions or ["nothing to do"],
    }


def print_summary(report: dict[str, Any]) -> None:
    verb = "WOULD" if report["mode"] == "ANALYSIS" else "WILL"
    print(f"\n[{report['mode']}] account {report['account']}", file=sys.stderr)
    for entry in report["users"]:
        print(f"- {entry['user']}", file=sys.stderr)
        for action in entry["actions"]:
            prefix = "" if action == "nothing to do" else f"{verb} "
            print(f"    {prefix}{action}", file=sys.stderr)
    for name in report["not_found_in_iam"]:
        print(f"- {name}\n    NOT FOUND in IAM, skipped", file=sys.stderr)
    keys = sum(len(e["access_keys"]) for e in report["users"])
    consoles = sum(e["console_access"] for e in report["users"])
    print(
        f"\nTotale: {len(report['users'])} utenti, {keys} access key, "
        f"{consoles} accessi console, {len(report['not_found_in_iam'])} non trovati.",
        file=sys.stderr,
    )


def apply_user(iam: Any, entry: dict[str, Any]) -> None:
    user_name = entry["user"]
    for key in entry["access_keys"]:
        iam.delete_access_key(UserName=user_name, AccessKeyId=key["id"])
    if entry["console_access"]:
        iam.delete_login_profile(UserName=user_name)


def save_report(report: dict[str, Any], account: str, mode: str) -> Path:
    OUTPUT_DIRECTORY.mkdir(exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    path = OUTPUT_DIRECTORY / f"deprovision-{stamp}-{account}-{mode.lower()}.json"
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return path


def main() -> int:
    args = parse_args()
    input_path = (BASE_DIRECTORY / args.input).resolve()
    if not input_path.is_file():
        print(f"File non trovato: {input_path}", file=sys.stderr)
        return 2
    requested = read_users(input_path)

    session = boto3.Session(profile_name=args.profile)
    account = session.client("sts").get_caller_identity()["Account"]
    if args.expected_account and args.expected_account != account:
        print(
            f"Account {account} diverso da quello atteso {args.expected_account}.",
            file=sys.stderr,
        )
        return 2

    iam = session.client("iam")
    existing = list_iam_users(iam)
    mode = "APPLY" if args.apply else "ANALYSIS"

    plan: list[dict[str, Any]] = []
    not_found: list[str] = []
    for name in requested:
        actual = existing.get(name.lower())
        if actual is None:
            not_found.append(name)
        else:
            plan.append(plan_user(iam, actual))

    report: dict[str, Any] = {
        "warning": "ANALYSIS: nessuna modifica effettuata."
        if mode == "ANALYSIS"
        else "APPLY: modifiche applicate.",
        "mode": mode,
        "account": account,
        "profile": args.profile,
        "input": args.input,
        "users": plan,
        "not_found_in_iam": not_found,
        "status": "ANALYSIS_COMPLETE",
    }

    if args.apply:
        report["status"] = "PLANNED"
        save_report(report, account, mode)
        done: list[str] = []
        try:
            for entry in plan:
                apply_user(iam, entry)
                done.append(entry["user"])
            report["status"] = "COMPLETED"
        except ClientError as error:
            report["status"] = "FAILED"
            report["error"] = str(error)
        report["completed_users"] = done

    path = save_report(report, account, mode)
    report["report_file"] = str(path)
    print_summary(report)
    print(f"Report: {path}", file=sys.stderr)
    print(json.dumps(report, indent=2))
    return 1 if report["status"] == "FAILED" else 0


if __name__ == "__main__":
    sys.exit(main())

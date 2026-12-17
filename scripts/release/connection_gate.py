"""Check the installed Mac helper before any ADA release operation. Never recover implicitly."""
import json
import os
from pathlib import Path
import subprocess
import sys


def check(helper, target, port, record, runner=subprocess.run):
    helper = Path(helper)
    if not helper.is_absolute() or not helper.is_file():
        raise SystemExit('ADA preflight helper missing. See the release runbook.')
    # The publisher may reuse an SSH connection. The helper must always use a fresh one.
    env = os.environ.copy()
    env['PATH'] = os.defpath
    try:
        probe = runner([sys.executable, str(helper), '--check', '--json'],
                       capture_output=True, timeout=150, env=env)
    except (OSError, subprocess.TimeoutExpired):
        record(None, {'status': 'PROBE_NOT_COMPLETED'}, False)
        raise SystemExit('ADA preflight did not complete. No deployment attempted.') from None
    try:
        result = json.loads(probe.stdout)
        if not isinstance(result, dict):
            result = {}
    except (ValueError, UnicodeError):
        result = {}
    ok = (probe.returncode == 0 and result.get('ready') is True
          and type(result.get('exit_code')) is int and result['exit_code'] == 0 and result.get('status') == 'READY'
          and result.get('deployment_performed') is False
          and str(result.get('port')) == str(port)
          and str(result.get('user'))+'@'+str(result.get('host')) == target)
    record(probe.returncode, result, ok)
    if not ok:
        raise SystemExit('ADA connection check did not pass. Inspect the private probe record before continuing.')


def preflight(private):
    state = private.state_dir()
    settings = state / 'ada-preflight-path'
    if not settings.is_file():
        raise SystemExit('Configure the private ADA helper path before publishing.')
    helper = Path(settings.read_text().strip())
    def record(code, result, ok):
        import datetime
        name = state / 'ada-preflight.jsonl'
        with os.fdopen(os.open(name,os.O_CREAT|os.O_APPEND|os.O_WRONLY,0o600),'a') as f:
            print(json.dumps(dict(at=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                                  exit_code=code, status=result.get('status'), ready=ok,
                                  log_path=result.get('log_path'))),file=f)
        print('ADA fresh SSH check', 'passed' if ok else 'failed', 'exit', code, flush=True)
    check(helper,private.get('ada.sshHost'),private.get('ada.sshPort'),record)

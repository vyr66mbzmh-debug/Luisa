"""OPS-071. Synthetic probe responses only. No network, identities or service restart."""
from pathlib import Path
import json
import os
import subprocess
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts/release'))
import connection_gate
import private


class ConnectionGateTests(unittest.TestCase):
    def setUp(self):
        self.ready = dict(ready=True, exit_code=0, status='READY', user='test',
                          host='school.invalid', port=22, deployment_performed=False)
        self.record = Mock()

    def probe(self, code, raw):
        run = Mock(return_value=subprocess.CompletedProcess([],code,stdout=raw))
        connection_gate.check(Path(__file__).resolve(),'test@school.invalid',22,self.record,run)
        return run

    def test_read_only_fresh_probe(self):
        run=self.probe(0,json.dumps(self.ready))
        self.assertEqual(run.call_args.args[0], [sys.executable, str(Path(__file__).resolve()), '--check','--json'])
        self.assertEqual(run.call_args.kwargs['env']['PATH'],os.defpath)
        self.record.assert_called_with(0,self.ready,True)

    def test_nonzero_and_malformed_results_stop(self):
        for code,raw in [(10,json.dumps(self.ready)),(20,''),(0,'null'),(0,'not JSON'),(0,'{}')]:
            with self.subTest(code=code,raw=raw), self.assertRaises(SystemExit):
                self.probe(code,raw)
            self.assertFalse(self.record.call_args.args[2])

    def test_identity_and_status_must_match(self):
        for change in [dict(ready=False),dict(ready='true'),dict(port=23),dict(user='other'),
                       dict(host='other.invalid'),dict(status='BLOCKED'),dict(exit_code=12),dict(exit_code=False),
                       dict(deployment_performed=True)]:
            with self.subTest(change=change), self.assertRaises(SystemExit):
                self.probe(0,json.dumps(self.ready|change))

    def test_failure_does_not_authorise_next_operation(self):
        cfg={'sshHost':'test@school.invalid','sshPort':22}
        with patch.object(private,'_checked_target',None), patch.object(private,'get',side_effect=lambda key: cfg if key=='ada' else cfg[key.split('.')[1]]), patch.object(connection_gate,'preflight',side_effect=[SystemExit(10),None,None]) as check:
            with self.assertRaises(SystemExit):
                private.ssh_command()
            private.ssh_command()
            private.ssh_command()
            self.assertEqual(check.call_count,2)
            cfg['sshPort']=23
            private.ssh_command()
            self.assertEqual(check.call_count,3)

    def test_timeout_or_missing_tool_blocks_remote(self):
        for error in [OSError(),subprocess.TimeoutExpired('test',150)]:
            with self.assertRaises(SystemExit):
                connection_gate.check(Path(__file__).resolve(),'test@school.invalid',22,self.record,Mock(side_effect=error))
            self.record.assert_called_with(None,{'status':'PROBE_NOT_COMPLETED'},False)

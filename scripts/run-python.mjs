// PYTHON may point to an installed interpreter on Windows, macOS or Linux.
import { spawn } from 'node:child_process';
const child = spawn(process.env.PYTHON || 'python3', process.argv.slice(2), { stdio: 'inherit' });
child.on('error', error => {
  console.error('Python could not start. Set PYTHON to your Python 3.10+ executable. ' + error.message);
  process.exitCode = 1;
});
child.on('exit', code => { process.exitCode = code === null ? 1 : code; });

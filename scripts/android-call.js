#!/usr/bin/env node
import fs from 'fs';
import process from 'process';
import { spawnSync } from 'child_process';

function printHelp() {
  console.log(`Android auto-dial helper\n\nUsage:\n  node scripts/android-call.js --number +919999999999\n  node scripts/android-call.js --file numbers.txt --delay 8\n  npm run android:call -- --number +919999999999\n\nOptions:\n  --number <number>      Single number to dial\n  --numbers <list>       Comma-separated list of numbers\n  --file <path>          Text file containing one number per line\n  --delay <seconds>      Delay between calls (default: 5)\n  --dry-run              Print the ADB commands without sending them\n  --help                 Show this help\n`);
}

function parseArgs(argv) {
  const args = {
    delay: 5,
    dryRun: false,
    numbers: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--number') {
      args.numbers.push(argv[++i]);
    } else if (token === '--numbers') {
      const values = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
      args.numbers.push(...values);
    } else if (token === '--file') {
      const filePath = argv[++i];
      const content = fs.readFileSync(filePath, 'utf8');
      const items = content.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      args.numbers.push(...items);
    } else if (token === '--delay') {
      args.delay = Number(argv[++i]);
    } else if (token === '--dry-run') {
      args.dryRun = true;
    }
  }

  if (args.numbers.length === 0) {
    args.help = true;
  }

  return args;
}

function runCommand(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  return result;
}

function getConnectedDevices() {
  const result = runCommand('adb', ['devices']);
  if (result.status !== 0) {
    throw new Error(result.stderr || 'ADB is not available or not configured correctly.');
  }

  const lines = result.stdout.split(/\r?\n/).filter(Boolean);
  const devices = lines
    .slice(1)
    .map((line) => line.trim().split(/\s+/)[0])
    .filter(Boolean);

  return devices;
}

function normalizeNumber(input) {
  const cleaned = String(input).replace(/[^0-9+]/g, '');
  if (!cleaned) {
    throw new Error(`Invalid phone number: ${input}`);
  }
  return cleaned;
}

function dialNumber(number, delaySeconds, dryRun) {
  const normalized = normalizeNumber(number);
  const command = ['shell', 'am', 'start', '-a', 'android.intent.action.CALL', '-d', `tel:${normalized}`];

  console.log(`\n[Call] ${normalized}`);
  if (dryRun) {
    console.log(`Would run: adb ${command.join(' ')}`);
    return;
  }

  const result = runCommand('adb', command);
  if (result.status !== 0) {
    throw new Error(result.stderr || `Failed to dial ${normalized}`);
  }

  console.log(`Issued dial command for ${normalized}`);
  console.log(`Core Android USB dial flow active. No media player playback will be started.`);

  if (delaySeconds > 0) {
    const ms = delaySeconds * 1000;
    console.log(`Waiting ${delaySeconds}s before the next call...`);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const numbers = args.numbers.map(normalizeNumber);
  if (!numbers.length) {
    console.error('No numbers provided.');
    process.exit(1);
  }

  try {
    if (!args.dryRun) {
      const devices = getConnectedDevices();
      if (!devices.length) {
        console.error('No Android device detected. Connect the phone via USB and enable USB debugging.');
        process.exit(1);
      }
      console.log(`Connected devices: ${devices.join(', ')}`);
    } else {
      console.log('Dry run mode: not checking for connected devices.');
    }

    for (const number of numbers) {
      dialNumber(number, args.delay, args.dryRun);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

main();

# Free Local Calling Agent Setup

This setup is for free local testing without Twilio. It uses Asterisk as a local SIP PBX.

## What Works Free

- SIP-to-SIP calls on the same network.
- A test extension that answers and says a Truline welcome greeting.
- A ready extension placeholder for the AI bridge.

## What Is Not Free

- Calling real mobile numbers needs a SIP trunk, GSM gateway, or provider.
- USB Android cannot reliably inject AI voice into a normal cellular call.

## Install Requirements

Install Docker Desktop or Docker Engine first.

Then install a SIP softphone on two devices or on one device plus desktop:

- Zoiper
- MicroSIP
- Linphone

## Start Asterisk

From the project root:

```bash
cd asterisk
docker compose up -d
```

Check logs:

```bash
docker logs -f truline-asterisk
```

## Add The Welcome Audio

Asterisk needs an audio file at:

```text
asterisk/sounds/truline-welcome.wav
```

Format should be 8 kHz, mono WAV. The spoken text can be:

```text
Welcome to Truline Solution. How can I help you today?
```

You can generate this with any local/free TTS tool, record it manually, or export from an audio editor.

## Softphone Accounts

Register two softphones with these accounts:

```text
SIP server: your computer LAN IP
Port: 5060
Transport: UDP
Username: 6001
Password: truline6001
```

Second account:

```text
SIP server: your computer LAN IP
Port: 5060
Transport: UDP
Username: 6002
Password: truline6002
```

## Test Calls

- Call `6001` from `6002` for a normal SIP call.
- Call `700` to hear the Truline welcome greeting.
- Extension `701` is reserved for the AI bridge.

## AI Agent Bridge Plan

To make the receiver talk with the actual AI agent:

1. Asterisk receives the SIP call.
2. Extension `701` sends call control to ARI app `truline-ai-agent`.
3. A Node service captures caller audio.
4. Speech-to-text converts caller speech to text.
5. The existing core agent prompt generates the answer.
6. Text-to-speech plays the answer back into the call.

This is the correct free/open-source architecture. The first phase in this repo creates the PBX and SIP foundation.

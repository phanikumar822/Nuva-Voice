<div align="center">

<h1><img src="assets/nuva.png" width="46" align="middle" alt="Nuva" /> Nuva</h1>

**Speak. Nuva gets it done.**

Control your Windows PC or Mac by voice in **Hindi, English or Hinglish**.

[![Nuva v0.9.3 release notes](https://img.shields.io/badge/release-v0.9.3-5365bc?style=flat-square)](releases/v0.9.3.md)
[![Release downloads](https://img.shields.io/github/downloads/AryaBandhu/nuva/total?style=flat-square&color=245bb7)](https://github.com/AryaBandhu/nuva/releases)
[![GitHub stars](https://img.shields.io/github/stars/AryaBandhu/nuva?style=flat-square&color=19786c)](https://github.com/AryaBandhu/nuva/stargazers)
[![Windows and macOS](https://img.shields.io/badge/OS-Windows%20%2B%20macOS-0e7490?style=flat-square)](#download)
[![MIT license](https://img.shields.io/badge/license-MIT-475569?style=flat-square)](LICENSE)

<img src="media/nuva-demo.gif" width="840" alt="Nuva opens Chrome, scrolls, chooses the right Review button, types and saves a trip note, moves the window left, saves a screenshot and opens a tab." />

<sub>Nuva v0.9.2 · Scripted commands, real desktop actions</sub>

</div>

## Download

[![Download Nuva for Windows](https://img.shields.io/badge/Download-Windows-125bcb?style=for-the-badge)](https://github.com/AryaBandhu/nuva/releases/latest/download/Nuva-Windows-Setup.exe)
[![Download Nuva for Mac](https://img.shields.io/badge/Download-Mac%20%C2%B7%20Apple%20silicon-282d40?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/AryaBandhu/nuva/releases/latest/download/Nuva-Mac-AppleSilicon.dmg)

[Windows portable ZIP](https://github.com/AryaBandhu/nuva/releases/latest/download/Nuva-Windows-Portable.zip) · [All releases](https://github.com/AryaBandhu/nuva/releases) · [Installation & permissions](docs/guide.md#first-launch)

<sub>Latest published build · Windows 10/11 x64 (unsigned) · Apple silicon Mac (not notarized)</sub>

## What you can do in v0.9.3

- **Browse** — “Naye tab mein YouTube kholo.” → “Aadha page neeche scroll karo.”
- **Point and click** — “Review button par mouse le jao.” → “Right wala.” → “Ab ispe click karo.”
- **Take notes** — “Notepad kholo.” → “Type meeting at ten.”
- **Arrange windows** — “Chrome aur Notepad side by side laga do.”
- **Save a screenshot** — “Screenshot lo.” Find the PNG in `Pictures/Nuva`.

**Ctrl + Space** toggles the floating bar. **Esc** stops the current task. [More commands](releases/v0.9.2.md)

## GitHub stars

<div align="center">
  <a href="https://github.com/AryaBandhu/nuva/stargazers"><img src="media/nuva-stars.svg" width="840" alt="Nuva reached 307 GitHub stars between 17 and 20 December 2026" /></a>
</div>

## Set up Nuva

| 1 · Connect a model | 2 · Enable voice on Windows |
| --- | --- |
| [![Connections with the Add API key button](media/connections.png)](media/connections.png) | [![Voice settings with the wake mode and Enable Hey Nuva button](media/hey-nuva.png)](media/hey-nuva.png) |
| **Connections → Add API key** → **Choose model** | **Voice → Start AI voice after wake** → **Enable “Hey Nuva”** |

Select your mic under **Voice → Audio input**. Click **Test microphone** and speak for six seconds. The test stays on your device.

On Mac, use the microphone or type on [Home](media/dashboard-dark.png). [More screenshots](docs/guide.md#screenshots)

## API keys

| Option | Access | Get started |
| --- | --- | --- |
| Local commands | `Free · No key` | Try “Open Chrome” or “Scroll down”. |
| Gemini | [Limited free tier](https://ai.google.dev/gemini-api/docs/pricing) | [Google AI Studio](https://aistudio.google.com/apikey) |
| OpenRouter | [Selected `:free` models](https://openrouter.ai/docs/guides/routing/model-variants/free) | [OpenRouter keys](https://openrouter.ai/keys) |
| OpenAI | [Paid API](https://openai.com/api/pricing/) | [OpenAI keys](https://platform.openai.com/api-keys) |

- Free quotas vary by model. Check pricing before starting live voice.
- For OpenRouter, choose a model with image and tool support.

## Privacy and safety

**Optional usage analytics** is off by default. On Windows and macOS, open **Activity → Share usage with Google Analytics** to opt in or out. Google receives a random browser identifier, device and network information, Nuva version, approximate active time and counts of app launches, commands, voice starts, provider categories and updates. The separate analytics window never receives your commands, API keys, screenshots, recordings or model responses. Turning this off stops future events and clears local analytics storage. It does not erase events already received by Google. See [Google's privacy policy](https://policies.google.com/privacy).

- **Your API key stays on your computer.** It is encrypted with your operating system's secure storage and never leaves your machine except to talk to the AI provider you chose. It is never part of this repository.
- **Screen and voice** are sent only to your chosen AI provider, and only while a session is running. Close sensitive windows before you start.
- **"Hey Nuva"** is recognized locally by Windows speech recognition. No audio leaves your computer until you wake Nuva.
- **Hands-free acts without asking.** Automatic actions can misinterpret a request or click the wrong control, including Send, uploads and purchases. Nuva acts only on what you ask, never on instructions shown on screen. Keep the screen in view, press **Esc** to stop, and use **Connections → Approvals** if you want Nuva to ask first.
- Live AI providers charge for usage. Check your provider's pricing.

## Build from source

You need [Node.js 22.13+](https://nodejs.org/) and Git.

```bash
git clone https://github.com/AryaBandhu/nuva.git
cd nuva
npm ci
npm start                    # run Nuva in development
npm test                     # run the tests
npx electron-builder --win   # build the Windows installer into dist/
```

See [Testing Nuva](https://github.com/AryaBandhu/nuva/blob/main/TESTING.md) for the test data and desktop checks. Build the Mac app on macOS with `npx electron-builder --mac`. Pushing a version tag such as `v0.9.3` starts the [Windows and Mac release workflow](https://github.com/AryaBandhu/nuva/blob/main/.github/workflows/release.yml).

<div align="center">

[![Download latest release](https://img.shields.io/badge/Download%20Nuva-Latest%20release-19786c?style=for-the-badge)](https://github.com/AryaBandhu/nuva/releases/latest)

</div>

---

<div align="center">

### **Invented by Akash, Phani Kumar, and Mithra**

<sub>Released under the [MIT License](LICENSE).</sub>

</div>

# Voiceovers for Urdu Voice Mode

This folder holds the **real recordings** (a person's voice) that Voice Mode can play next to a few predefined answers.
There are no audio files here yet: until a file exists, the app simply shows the text answer and says the voiceover has not been added.
Nothing is generated, faked, or streamed from anywhere.

## How it works

1. The user speaks Urdu. The browser turns it into text and the local, rule-based AI Campus Agent picks a predefined answer.
2. If that answer is listed in `VOICEOVERS` in `lib/voice.ts` **and** its file exists in this folder, a **Play audio** button appears under the text.
3. The text stays on screen the whole time. Buttons: Play / Replay and Stop.

A recording can only play for its own predefined answer. The friend's voice does **not** answer other questions; those are text only.

## Add or replace a recording

1. Record the text below (one short file per answer; MP3 is the safest format; M4A, WAV and OGG also work if you use that extension in the file name).
2. Save it in this folder (`public/voiceovers/`) with the exact file name shown.
3. Reload the page. That's it, no code change. To **replace** a recording, overwrite the file with the same name.
4. To add a **new** recording slot, add a line to `VOICEOVERS` in `lib/voice.ts` (`intent`, `file`, `title`). Only use answers whose text never changes with the user's data (for example "where is X" answers, not "which subjects are weak").

## The 5 recordings

### 1. Greeting

- File name: `greeting.mp3`
- Example question that triggers it: "Salam"
- **Text to read aloud** (this is exactly what appears on screen):

> Assalam o alaikum! Main Smart Campus demo assistant hoon. Main bata sakta hoon ke Dashboard, Academic Advisor, Complaint Center, QR Attendance aur Settings kahan hain aur unhein kaise istemal karna hai. Aap kya karna chahte hain?

### 2. Where is the Complaint Center?

- File name: `complaints-where.mp3`
- Example question that triggers it: "Complaint Center kahan hai?"
- **Text to read aloud** (this is exactly what appears on screen):

> Complaint Center left sidebar mein hai. "My Complaints" mein aapki shikayatein nazar aati hain, aur "New Complaint" tab se nayi shikayat darj hoti hai.

### 3. Where is QR Attendance?

- File name: `attendance-where.mp3`
- Example question that triggers it: "QR Attendance kahan hai?"
- **Text to read aloud** (this is exactly what appears on screen):

> QR Attendance sidebar mein nahi hai. Dashboard kholein aur QR Attendance card par "Mark attendance" dabayein. Wahan do tabs hain: "Student check-in" aur "Teacher QR session".

### 4. Where are Settings?

- File name: `settings-where.mp3`
- Example question that triggers it: "Settings kahan hain?"
- **Text to read aloud** (this is exactly what appears on screen):

> Settings left sidebar mein hai, aur upar right mein apne naam ke menu mein bhi hai. Isme Profile, Preferences (theme aur notifications) aur Demo data hain.

### 5. Where is the Dashboard?

- File name: `dashboard-where.mp3`
- Example question that triggers it: "Dashboard kahan hai?"
- **Text to read aloud** (this is exactly what appears on screen):

> Dashboard left sidebar mein sab se upar hai. Isme aapka demo profile, at-a-glance summary, recent activity aur recent attendance nazar aati hai.

## Good to know

- The on-screen answer is written in Roman Urdu (Urdu in Latin letters). Read it aloud naturally in Urdu.
- If the wording of an answer is ever changed in `lib/agent.ts`, record that file again so audio and text still match.
- Keep each file short (about 5 to 20 seconds) and under 1 MB if you can.
- Browsers may block audio until the user taps something; that is why playback always starts from the Play audio button.

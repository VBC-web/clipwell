import type { PlatformKey } from '../lib/platforms';
import type { ToolFaq, ToolSection, ToolStep } from './tools';

export interface GuideContent {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  breadcrumbLabel: string;
  headline: string;
  headlineAccent: string;
  intro: string[];
  glance: string[];
  steps: ToolStep[];
  sections: ToolSection[];
  faqs: ToolFaq[];
  related: string[];
  platforms?: PlatformKey[];
  relatedGuides?: string[];
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  dateModified: string;
}

export const GUIDES: Record<string, GuideContent> = {
  'how-to-download-youtube-videos-on-iphone': {
    slug: 'how-to-download-youtube-videos-on-iphone',
    metaTitle: 'How to Download YouTube Videos on iPhone | Clipwell',
    metaDescription:
      'Save a public YouTube video on iPhone with Safari and Clipwell. Paste the link, choose a format, and find the MP4 in the Files app. No app or sign-in.',
    eyebrow: 'iPhone guide',
    breadcrumbLabel: 'Download YouTube videos on iPhone',
    headline: 'How to download a public YouTube video',
    headlineAccent: 'on an iPhone.',
    intro: [
      'You do not need a separate app to save a public YouTube video on an iPhone. A browser tab at clipwell.net does the job: copy the video link, paste it, choose an available format and let Safari save the MP4 file to your iPhone.',
      'This guide walks through the exact taps in Safari, where the downloaded file actually lands on iOS, and the limits to know before you start. Clipwell works with public videos only and never asks for your Google account.',
    ],
    glance: [
      'Works in Safari or Chrome on iOS — no app install needed',
      'Downloads land in the Files app, under Downloads',
      'Public videos, Shorts and finished live replays only',
      'No Google sign-in, cookies or browser extension needed from you',
      'One public video link at a time',
    ],
    steps: [
      {
        title: 'Copy the video link from YouTube',
        body: 'Open the public video in the YouTube app, tap Share, then Copy Link. A Shorts link or youtu.be link is fine too. Playlists, channel pages and private videos do not identify a single public video.',
      },
      {
        title: 'Open the Clipwell downloader in Safari',
        body: 'Go to clipwell.net/youtube-video-downloader/ in Safari or Chrome, or open clipwell.net and paste a supported link there. No app or account is required.',
      },
      {
        title: 'Paste the link and press Download',
        body: 'Tap the link field and paste. Clipwell checks that the address is a YouTube video link and reads the formats YouTube exposes. Pick a video quality, or open the Audio tab if you only want sound.',
      },
      {
        title: 'Start the download and allow it',
        body: 'Tap the download button for your chosen format. Safari asks for confirmation the first time a site downloads a file; tap Allow. The download runs in the browser and the finished file is saved on the phone.',
      },
      {
        title: 'Find the video in the Files app',
        body: 'Open the Files app and go to Downloads (On My iPhone > Downloads or iCloud Drive > Downloads, depending on your Safari settings). Tap the MP4 to play it. If Photos accepts the file, Share > Save Video copies it into your library.',
      },
    ],
    sections: [
      {
        heading: 'Where downloaded videos go on an iPhone',
        body: [
          'Safari saves downloaded files to the Files app rather than directly to Photos. Look under On My iPhone > Downloads, or inside iCloud Drive > Downloads if your Safari download location is set to iCloud Drive.',
          'MP4 files play directly from Files. To place a clip in Photos, open it in Files, tap Share and choose Save Video. If Photos does not show that option, the file uses a format or codec Photos does not accept, and it will still play from Files.',
        ],
      },
      {
        heading: 'Video, audio or text: pick the right option',
        body: [
          'For the full video, choose one of the video qualities listed after extraction. The list reflects the streams YouTube actually returns, so a video that only has a 720p rendition will not show a 4K option.',
          'For sound only, open the Audio tab and choose original audio or MP3 when it is offered, or use the separate YouTube to MP3 page. For a transcript instead of a file, use the YouTube transcript generator, which can load timed captions or transcribe the speech with Whisper.',
        ],
      },
      {
        heading: 'What does not work on iPhone, and why',
        body: [
          'Private, members-only, age-restricted and still-live videos are not supported, because Clipwell does not sign in or ask you for cookies. Playlists and channels are not batch-downloaded either; open the single video you need.',
          'Downloading a video does not give you the right to republish it. Save your own videos or clips you have permission to use, and follow YouTube’s terms.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I download YouTube videos on iPhone without an app?',
        answer:
          'Yes. Open clipwell.net in Safari or Chrome, paste the public YouTube link and choose an available format. The iPhone saves the MP4 to the Files app; no App Store download is needed.',
      },
      {
        question: 'Where do Clipwell downloads go on iPhone?',
        answer:
          'Safari saves them to the Files app, normally under Downloads on your iPhone or in iCloud Drive. Open the Files app, find the video and tap it to play.',
      },
      {
        question: 'How do I save the downloaded video to Photos?',
        answer:
          'Open the file in the Files app, tap Share and choose Save Video. This option appears for files Photos supports, typically H.264 MP4. If it is missing, the file can still be played from Files.',
      },
      {
        question: 'Why does Safari ask to allow downloads?',
        answer:
          'iOS asks for confirmation the first time a website tries to save a file. Tap Allow to let the download finish. This is a browser permission, not a Clipwell account or sign-in.',
      },
      {
        question: 'Can I download a YouTube Short on iPhone?',
        answer:
          'Yes, as long as it is public. Copy the Shorts link and paste it into Clipwell just like a regular video link.',
      },
      {
        question: 'Can I download private or age-restricted YouTube videos on iPhone?',
        answer:
          'No. Clipwell works only with public links and does not ask you for Google credentials, cookies or login sessions.',
      },
    ],
    related: ['youtube-shorts-downloader', 'youtube-to-mp3', 'youtube-transcript-generator'],
    platforms: ['youtube'],
    relatedGuides: ['how-to-transcribe-a-video-link', 'how-to-download-twitter-videos-on-iphone'],
    primaryCta: { label: 'Open the YouTube downloader', href: '/youtube-video-downloader/' },
    secondaryCta: { label: 'YouTube Shorts downloader', href: '/youtube-shorts-downloader/' },
    dateModified: '2026-12-24',
  },

  'how-to-download-instagram-reels': {
    slug: 'how-to-download-instagram-reels',
    metaTitle: 'How to Download Instagram Reels (No App Needed) | Clipwell',
    metaDescription:
      'Save a public Instagram Reel to your phone or computer with Clipwell. Copy the Reel link, paste it in the browser and download the available MP4. No login.',
    eyebrow: 'Instagram guide',
    breadcrumbLabel: 'Download Instagram Reels',
    headline: 'How to download a public Instagram Reel',
    headlineAccent: 'without an app.',
    intro: [
      'Instagram keeps Reels inside the app, but a public Reel has a share link you can paste into a browser. Clipwell reads that link, lists the qualities Instagram actually serves and lets you save the MP4 — without logging in or installing anything.',
      'The steps below work on iPhone, Android and desktop browsers. The same page also shows the post description and any caption track Instagram exposes, so you can keep context alongside the video.',
    ],
    glance: [
      'Public Reels, feed videos and IGTV only',
      'No Instagram login, cookies or app install',
      'Works on iPhone, Android and desktop browsers',
      'MP4 quality follows what Instagram exposes',
      'Watermarks are left untouched',
    ],
    steps: [
      {
        title: 'Open the public Reel and copy its link',
        body: 'In the Instagram app, tap the three-dot menu on the Reel and choose Copy link. On the web, copy the address from the browser bar. Direct /reel/ links and instagram.com/share/... app links both work; a profile or story link does not.',
      },
      {
        title: 'Open the Clipwell Reels page',
        body: 'In any browser, go to clipwell.net/instagram-reels-downloader/ or clipwell.net/instagram-video-downloader/. No account is needed and Clipwell never asks you to sign in to Instagram.',
      },
      {
        title: 'Paste the link and press Download',
        body: 'Tap the link field, paste the Reel address and press Download. Clipwell follows share links when needed and extracts the post. A link from another platform gets a suggestion for the right downloader.',
      },
      {
        title: 'Pick the available quality and save',
        body: 'Choose the video quality listed and start the download. The browser saves the MP4 to your Downloads folder on a computer, or to the Files app / Downloads on a phone. If the Reel exposes an audio-only stream, the Audio tab can offer that too.',
      },
      {
        title: 'Keep the description or captions if you need them',
        body: 'The post description can be copied from the results panel. If Instagram exposed timed caption tracks, they can be read as text; for a full spoken transcript, use the Instagram transcript tool.',
      },
    ],
    sections: [
      {
        heading: 'iPhone, Android or desktop: what changes',
        body: [
          'On a computer, the file lands in the browser’s Downloads folder. On iPhone, Safari saves it to the Files app under Downloads; on Android, Chrome saves it to the Downloads folder and it usually appears in Gallery or Files. The Clipwell steps are identical on every platform.',
          'Clipwell runs in the browser and needs JavaScript. It does not install an app, request storage permissions or connect to your Instagram account.',
        ],
      },
      {
        heading: 'Why the Reel quality may be lower than expected',
        body: [
          'Instagram publishes one or a few renditions for each post. Clipwell lists exactly those streams and does not upscale a smaller source or relabel a re-encode as HD. A single 720p MP4 option is a normal, honest result.',
          'Clipwell also does not remove Instagram watermarks or strip attribution. The saved file is the public file as Instagram serves it.',
        ],
      },
      {
        heading: 'Private accounts, stories and reuse rights',
        body: [
          'Private accounts, close friends posts, stories, highlights and login-only Reels cannot be downloaded. Clipwell does not accept Instagram cookies or credentials and does not bypass any access control.',
          'Only save Reels you own or have permission to use. Reels often include licensed music or another creator’s footage, and public visibility does not grant reuse rights.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I download an Instagram Reel without an app?',
        answer:
          'Open the public Reel, tap the three-dot menu and choose Copy link. Paste that link into clipwell.net/instagram-reels-downloader/ in any browser, press Download and choose the available quality. No app or Instagram login is required.',
      },
      {
        question: 'Can I download Instagram Reels without logging in?',
        answer:
          'Yes. Clipwell never asks for an Instagram account or cookies. The Reel itself must be public so Instagram serves it without a session.',
      },
      {
        question: 'Where are downloaded Reels saved on my phone?',
        answer:
          'On iPhone, Safari saves the file to the Files app under Downloads. On Android, Chrome saves it to the Downloads folder. On desktop computers, it lands in the browser’s downloads folder.',
      },
      {
        question: 'Why is an Instagram share link not working?',
        answer:
          'Some app share links expire or lead to a login wall. If the share link fails, open the Reel directly, copy the full instagram.com/reel/... address and try again.',
      },
      {
        question: 'Does Clipwell remove the Instagram watermark?',
        answer:
          'No. Clipwell downloads the public Reel as Instagram serves it and does not offer watermark removal.',
      },
      {
        question: 'Can I download a whole Instagram profile or story?',
        answer:
          'No. Clipwell handles one public Reel, feed video or IGTV post at a time. Profiles, stories and highlights are not supported.',
      },
    ],
    related: ['instagram-reels-downloader', 'instagram-audio-downloader', 'instagram-transcript-generator'],
    platforms: ['instagram'],
    relatedGuides: ['how-to-copy-instagram-captions', 'how-to-transcribe-a-video-link'],
    primaryCta: { label: 'Open the Instagram Reels downloader', href: '/instagram-reels-downloader/' },
    secondaryCta: { label: 'Instagram downloader', href: '/instagram-video-downloader/' },
    dateModified: '2026-12-24',
  },

  'how-to-download-twitch-vods': {
    slug: 'how-to-download-twitch-vods',
    metaTitle: 'How to Download Twitch VODs (Public VODs & Clips) | Clipwell',
    metaDescription:
      'Save a public Twitch VOD, highlight or clip in your browser with Clipwell. Copy the link, pick a real rendition and find the file. No login or screen recorder.',
    eyebrow: 'Twitch guide',
    breadcrumbLabel: 'Download Twitch VODs',
    headline: 'How to download a public Twitch VOD',
    headlineAccent: 'without screen recording.',
    intro: [
      'Twitch does not offer a simple Save button for every replay, and screen recording a multi-hour stream is slow and lossy. Clipwell reads the public VOD, highlight or clip link and lists the renditions Twitch is already serving, so you can save the file directly in your browser.',
      'This guide explains which Twitch links work, how to choose a quality, where the file goes on desktop and mobile, and what to do when a VOD is muted, expired or still live. No Twitch login, app install or browser extension is required.',
    ],
    glance: [
      'Public Twitch VODs, highlights and clips only',
      'No live recording, chat capture or Twitch login',
      'Quality follows the renditions Twitch exposes',
      'Muted VOD sections stay muted',
      'Files save through the browser on desktop and mobile',
    ],
    steps: [
      {
        title: 'Open the finished VOD, highlight or clip',
        body: 'Open the replay itself, not the channel’s live page. VODs and highlights usually use twitch.tv/videos/ followed by a numeric ID; clips use clips.twitch.tv or a channel /clip/ path. Copy the address from the browser bar or use Share > Copy link.',
      },
      {
        title: 'Open the Clipwell Twitch downloader',
        body: 'Go to clipwell.net/twitch-video-downloader/ in Safari, Chrome, Firefox or Edge. No app, account or extension is needed, and Clipwell never asks you to sign in to Twitch.',
      },
      {
        title: 'Paste the link and press Download',
        body: 'Clipwell validates the Twitch or clips.twitch.tv host and the video path, then reads public playback data. You see the stream title, channel, duration, thumbnail and the real quality options. A bare channel URL is rejected with an explanation.',
      },
      {
        title: 'Pick an available quality and start the job',
        body: 'Choose one of the listed renditions, such as the best available or a smaller file for a long VOD. Start the download and keep the tab open while the server prepares the file. Long VODs take noticeably longer than short clips.',
      },
      {
        title: 'Find the saved file on your device',
        body: 'On a computer the file lands in your browser’s Downloads folder. On iPhone or iPad it goes to the Files app under Downloads; on Android it goes to Downloads. The browser may ask for permission to save the file the first time.',
      },
    ],
    sections: [
      {
        heading: 'Which Twitch links Clipwell accepts',
        body: [
          'A VOD or highlight address is built around twitch.tv/videos/ and a numeric ID. Clips live on clips.twitch.tv or under a channel’s /clip/ path with a clip slug. Both families are accepted as long as the media is public and still available.',
          'A bare channel address such as twitch.tv/username is a live destination, not a finished video, so Clipwell rejects it. Subscriber-only, private, deleted and expired VODs are not accessible because the tool does not sign in or accept Twitch cookies. If the page does not play in a private window, the downloader cannot retrieve it.',
        ],
      },
      {
        heading: 'Why quality and download time vary',
        body: [
          'Twitch decides which renditions an anonymous viewer can receive for each VOD or clip. A long VOD may expose several quality levels, while a short clip may have only one. Clipwell builds the menu from what Twitch returns and never relabels a smaller stream as 1080p or upscales it.',
          'A multi-hour VOD is a large file, so fetching and preparing it can take several minutes even on a fast connection. Temporary storage and server capacity apply, and a platform-side change can interrupt a job. If something fails, Clipwell reports the reason instead of leaving an endless progress bar.',
        ],
      },
      {
        heading: 'Muted audio, chat and live streams',
        body: [
          'Twitch mutes some VOD audio to comply with music rights. That silence is part of the public playback and Clipwell does not unmute, replace or synthesise it. Chat is also separate from the video file and is not captured, so the result is a media file rather than a channel archive.',
          'Live broadcasts are not recorded. If a stream is still running, wait until the replay is published or use a clip. Recording a live channel would require a different tool and raises separate consent and terms questions that Clipwell does not take on.',
        ],
      },
      {
        heading: 'Transcripts, saving files and reuse',
        body: [
          'If you need the spoken words rather than the video, open the Twitch transcript generator and paste the same public VOD link. It loads timed captions when Twitch exposes them and otherwise runs Whisper on the audio, returning timestamped text you can copy or export as SRT, VTT or TXT.',
          'Downloaded files are temporary on Clipwell’s side and are cleaned up automatically, so move the saved file somewhere safe if you need it later. Only download VODs and clips you own or have permission to use. Public visibility does not grant reuse rights, and Twitch’s terms still apply.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I download a Twitch VOD?',
        answer:
          'Open the public VOD and copy its twitch.tv/videos/... link. Paste it into clipwell.net/twitch-video-downloader/, press Download and choose one of the quality options Twitch exposes. Subscriber-only, private and expired VODs are not supported.',
      },
      {
        question: 'Can I download Twitch clips and highlights too?',
        answer:
          'Yes. Public clips on clips.twitch.tv or a /clip/ path and public highlights are accepted alongside full VODs. Clips are short, separate transcodes, so they often expose fewer quality options than the original broadcast.',
      },
      {
        question: 'Do I need a Twitch account, app or browser extension?',
        answer:
          'No. Clipwell runs in any modern browser and does not ask for Twitch credentials, cookies or an extension. The VOD, highlight or clip itself must be public so Twitch serves it without a session.',
      },
      {
        question: 'Why is part of my Twitch VOD silent?',
        answer:
          'Twitch mutes some VOD audio for music licensing reasons. The mute is part of the public playback experience, and Clipwell does not bypass it or replace the audio with another track.',
      },
      {
        question: 'Can Clipwell record a live Twitch stream or download chat?',
        answer:
          'No. Live recording and chat capture are not supported. Clipwell downloads finished public VODs, highlights and clips. For a live channel, wait for the replay to be published or use a clip.',
      },
      {
        question: 'Why was my Twitch channel URL rejected?',
        answer:
          'A channel page points at a live destination and does not identify a finished video. Open Past Broadcasts or the specific clip, then copy the URL that contains /videos/, /clip/ or the clips.twitch.tv domain.',
      },
      {
        question: 'How do I get a transcript from a Twitch VOD?',
        answer:
          'Use the Clipwell Twitch transcript generator with the same public VOD or clip link. It loads platform captions if Twitch exposes them, or transcribes the audio with Whisper, and lets you copy or export the timestamped text as SRT, VTT or TXT.',
      },
    ],
    related: ['twitch-transcript-generator', 'video-to-text', 'kick-transcript-generator'],
    platforms: ['twitch'],
    relatedGuides: ['how-to-download-kick-vods', 'how-to-transcribe-a-video-link'],
    primaryCta: { label: 'Open the Twitch downloader', href: '/twitch-video-downloader/' },
    secondaryCta: { label: 'Twitch transcript generator', href: '/twitch-transcript-generator/' },
    dateModified: '2026-12-30',
  },

  'how-to-download-kick-vods': {
    slug: 'how-to-download-kick-vods',
    metaTitle: 'How to Download Kick VODs & Clips | Clipwell',
    metaDescription:
      'Save a public Kick VOD or clip in your browser with Clipwell. Find the right link, choose an available quality and locate the file. No login or live recording.',
    eyebrow: 'Kick guide',
    breadcrumbLabel: 'Download Kick VODs',
    headline: 'How to download a public Kick VOD',
    headlineAccent: 'or clip.',
    intro: [
      'Kick stores past broadcasts and clips behind link shapes that can look close to a live channel URL. Clipwell checks for a video or clip identifier before extraction, so you can save a finished public VOD or clip without installing a tool or signing in.',
      'The steps below cover how to find the right Kick link, pick a quality from those actually returned, and understand the limits: no live recording, no chat archive and no subscriber-only content.',
    ],
    glance: [
      'Public Kick VODs and clips only',
      'Direct video or clip links, not channel pages',
      'No Kick login, cookies or app install',
      'No live recording or chat capture',
      'Quality comes from the source, never upscaled',
    ],
    steps: [
      {
        title: 'Open the VOD or clip itself',
        body: 'Open the past broadcast or clip in Kick, not the channel’s live page. Copy the address from the individual video view. Kick links often use a channel path with ?video= or ?clip=, or a /video, /videos, /clip or /clips path with an identifier.',
      },
      {
        title: 'Open the Clipwell Kick downloader',
        body: 'Go to clipwell.net/kick-video-downloader/ in any modern browser. No app, Kick account or extension is needed, and Clipwell never asks you to sign in.',
      },
      {
        title: 'Paste the link and press Download',
        body: 'Clipwell confirms the kick.com host and looks for a video or clip identifier. A bare kick.com/username address is a live channel page and is rejected with a clear explanation. For a valid link, you see the title, channel, duration, thumbnail and real formats.',
      },
      {
        title: 'Choose an available rendition',
        body: 'Clips often expose only one rendition, while VODs may have several. Pick the quality you want and start the download. Keep the tab open while the server prepares the file, especially for a long past broadcast.',
      },
      {
        title: 'Locate the saved file',
        body: 'On desktop the file goes to the browser’s Downloads folder. On iPhone and iPad it lands in the Files app under Downloads; on Android it goes to Downloads. Allow the browser’s download permission if it asks the first time.',
      },
    ],
    sections: [
      {
        heading: 'Telling a Kick VOD link from a clip link',
        body: [
          'A Kick VOD address identifies a past broadcast and usually carries a video identifier, commonly a ?video= query parameter or a /video or /videos path. A clip link identifies a short highlight, usually with ?clip= or a /clip or /clips path. Both are individual media URLs that Clipwell can validate.',
          'A bare kick.com/username URL is the channel’s live page, even if a video happens to be playing in a pinned player. It does not identify one finished file, so Clipwell refuses it. If you copied a shortened share link, open it in a browser first and copy the final address.',
        ],
      },
      {
        heading: 'Why a Kick clip may have only one quality',
        body: [
          'Kick creates clip renditions as separate short transcodes. They can be smaller or lower resolution than the original broadcast, and many clips expose just one version. Clipwell lists exactly what Kick returns and does not reconstruct a full-resolution source from a lower-quality clip.',
          'VODs may expose more choices, but the menu still depends on what the platform serves to an anonymous request. The duration and size of a long VOD also affect how long the job takes. Temporary server limits apply, and the downloader reports a useful error if a format cannot be prepared.',
        ],
      },
      {
        heading: 'Live streams, gone VODs and missing captions',
        body: [
          'Live channels are not recorded. A Kick stream that is still running has no finished file for this tool to prepare, so wait for the replay or use a clip. Deleted, private and subscriber-only VODs are also unsupported because Clipwell does not accept Kick credentials or cookies.',
          'Kick does not expose subtitle tracks for every VOD or clip. When none is returned, the panel says so rather than generating an empty caption file. If you need the spoken words, use the Kick transcript generator, which can run Whisper on the audio and return timestamped text.',
        ],
      },
      {
        heading: 'Chat, files and permission to reuse',
        body: [
          'Kick chat is not part of the video stream and is not captured. The downloader returns a media file, not an archive of the channel page. Downloaded files are temporary on Clipwell’s side and expire automatically, so keep your own copy if you need it later.',
          'Only download VODs and clips you own or have permission to use. A public Kick page is not a licence to republish someone else’s stream, and the broadcaster’s rights and Kick’s terms still apply. If you clip a stream for commentary or study, keep the source and attribution attached.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I download a Kick VOD?',
        answer:
          'Open the public past broadcast and copy its direct link, usually a kick.com address with ?video= or a /video path. Paste it into clipwell.net/kick-video-downloader/, press Download and choose an available quality. Live channels, private videos and subscriber-only VODs are not supported.',
      },
      {
        question: 'How do I download a Kick clip?',
        answer:
          'Open the public clip and copy its link, which includes ?clip= or a /clip path. Paste it into Clipwell and press Download. Clips are short separate transcodes, so they often offer only one quality.',
      },
      {
        question: 'Why does Clipwell say my Kick link is a channel page?',
        answer:
          'A bare kick.com/username address points at the live channel and does not identify a finished VOD or clip. Open the VOD or clip itself and copy the URL containing the video or clip identifier.',
      },
      {
        question: 'Can I download a Kick VOD or clip on iPhone?',
        answer:
          'Yes. Open clipwell.net/kick-video-downloader/ in Safari, paste the public Kick link and download the format you want. iOS saves the file to the Files app under Downloads, and Chrome on Android saves it to Downloads.',
      },
      {
        question: 'Can Clipwell record a live Kick stream or save chat?',
        answer:
          'No. Live recording and chat capture are not part of the downloader. Clipwell handles finished public VODs and clips only; chat is separate from the video stream.',
      },
      {
        question: 'Why is a Kick clip lower quality than the stream?',
        answer:
          'Kick creates clip renditions as separate short transcodes that may be smaller than the original broadcast. Clipwell downloads the clip file Kick exposes and does not upscale it or invent another rendition.',
      },
      {
        question: 'How do I transcribe a Kick VOD or clip?',
        answer:
          'Open the Clipwell Kick transcript generator and paste the same public link. It runs Whisper on the audio because Kick does not expose captions for most media, then returns timestamped text you can copy or export as SRT, VTT or TXT.',
      },
    ],
    related: ['kick-transcript-generator', 'twitch-transcript-generator', 'video-to-text'],
    platforms: ['kick'],
    relatedGuides: ['how-to-download-twitch-vods', 'how-to-transcribe-a-video-link'],
    primaryCta: { label: 'Open the Kick downloader', href: '/kick-video-downloader/' },
    secondaryCta: { label: 'Kick transcript generator', href: '/kick-transcript-generator/' },
    dateModified: '2026-12-30',
  },

  'how-to-download-twitter-videos-on-iphone': {
    slug: 'how-to-download-twitter-videos-on-iphone',
    metaTitle: 'How to Download X (Twitter) Videos on iPhone | Clipwell',
    metaDescription:
      'Save a public X (Twitter) video to your iPhone with Safari and Clipwell. Copy the post link, pick an MP4 rendition and find it in the Files app. No app or login.',
    eyebrow: 'X on iPhone guide',
    breadcrumbLabel: 'Download X (Twitter) videos on iPhone',
    headline: 'How to download an X (Twitter) video',
    headlineAccent: 'on an iPhone.',
    intro: [
      'The X app can play a video but does not hand you the file. On iPhone, Safari can save a public video from a direct post link in a few taps: copy the post URL, paste it into Clipwell, choose an available MP4 rendition and let iOS save it to the Files app.',
      'This guide follows the iPhone flow from the X app to the Files app. It covers the link formats that work, how to handle a t.co short link, where the download lands, and which posts fall outside the public-only scope.',
    ],
    glance: [
      'Works in Safari or Chrome on iOS, with no app to install',
      'Public X posts with native video only',
      'Direct x.com or twitter.com status links accepted',
      'MP4 files save to the Files app',
      'No X login, cookies or Clipwell account involved',
    ],
    steps: [
      {
        title: 'Copy the direct post link from X',
        body: 'Open the public post with the video in the X app, tap the share icon and choose Copy Link. If the share sheet gives you a t.co address, paste it into Safari once, let it redirect and copy the final x.com/.../status/... URL instead.',
      },
      {
        title: 'Open the Clipwell downloader in Safari',
        body: 'Visit clipwell.net/twitter-video-downloader/ in Safari or Chrome on the iPhone. You can also open clipwell.net and paste the link there. No app from the App Store and no X sign-in are needed.',
      },
      {
        title: 'Paste the link and press Download',
        body: 'Tap the link field, paste the status URL and press Download. Clipwell checks that the address is a direct X or Twitter post and reads the public media. If the post is protected, subscriber-only or unavailable, it stops with an explanation.',
      },
      {
        title: 'Pick a listed rendition and allow the download',
        body: 'Choose one of the MP4 qualities X exposes. Some posts offer only one. Tap the download action; Safari asks for permission the first time a site saves a file, so tap Allow and keep the tab open until the job finishes.',
      },
      {
        title: 'Find the video in the Files app',
        body: 'Open Files and go to Downloads, either under On My iPhone or inside iCloud Drive depending on your Safari settings. Tap the MP4 to play it. If Photos supports the file, tap Share > Save Video to copy it into your photo library.',
      },
    ],
    sections: [
      {
        heading: 'Why t.co links fail on X',
        body: [
          'A t.co address is X’s short redirect, not the post itself, and it can point outside X or expire. Clipwell rejects those short links on purpose. Opening the link in Safari reveals the final address, which looks like x.com/username/status/1234567890 or an /i/status/... form.',
          'Old twitter.com status links work too, including mobile and www subdomains. The link must point at the specific post that contains the video; a profile, search result, thread without a selected post or bookmark folder is not a single video URL.',
        ],
      },
      {
        heading: 'Where the MP4 goes on an iPhone',
        body: [
          'Safari saves downloads to the Files app rather than directly to Photos. Look under On My iPhone > Downloads, or under iCloud Drive > Downloads if your download location is set to iCloud Drive. The file plays directly from Files, even when the Photos app does not accept it.',
          'To move a clip into Photos, open it in Files, tap Share and choose Save Video. That option normally appears for H.264 MP4 files. If it is missing, the file uses a container or codec Photos does not import; it still plays from Files, and you can move it to another app from there.',
        ],
      },
      {
        heading: 'Protected posts, Spaces and multiple videos',
        body: [
          'Only public posts with native video can be downloaded. Protected accounts, subscriber-only posts, Spaces and live broadcasts require a session or are not finished video files, so Clipwell does not support them and never asks for X credentials or cookies.',
          'If a post attaches several videos, Clipwell processes the first media entry the public post exposes and does not create a multi-file archive. Check the thumbnail and title after extraction to confirm you have the clip you meant to save before starting the download.',
        ],
      },
      {
        heading: 'Video or transcript?',
        body: [
          'The X downloader shows the post text and any timed captions alongside the media, so you can copy context or load a caption track when one is exposed. If you only need the spoken words, the X transcript generator uses the same public link, falls back to Whisper for audio and exports SRT, VTT or TXT.',
          'A public post is not a licence to reuse its video. Save clips you recorded, clips you have permission to use or material covered by a valid exception where you live. News, sports and music clips usually belong to someone else, and reposting them can breach copyright and X’s terms.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I download an X (Twitter) video on iPhone?',
        answer:
          'Copy the direct status link from the public post, open clipwell.net/twitter-video-downloader/ in Safari, paste the link and press Download. Choose an available MP4 quality and tap Allow when iOS asks to save the file. The video lands in the Files app under Downloads.',
      },
      {
        question: 'Do I need an app to save X videos on iPhone?',
        answer:
          'No. Clipwell runs in Safari or Chrome on iOS. You can copy the post link from the X app, but no additional app, shortcut or browser extension is required, and Clipwell does not ask you to sign in to X.',
      },
      {
        question: 'Why does Clipwell reject my t.co link?',
        answer:
          't.co is a short redirect that can lead outside X or expire. Open the short link in Safari, wait for the final x.com or twitter.com status page and copy that address. It should contain /status/ followed by a numeric post ID.',
      },
      {
        question: 'Where do downloaded X videos go on iPhone?',
        answer:
          'Safari saves them to the Files app, normally under On My iPhone > Downloads or iCloud Drive > Downloads. Open Files to play the MP4, or tap Share > Save Video to add it to Photos when the format is supported.',
      },
      {
        question: 'Can I download video from a protected X account?',
        answer:
          'No. Protected accounts and subscriber-only posts require a signed-in follower session. Clipwell works only with public posts and does not accept X cookies, passwords or login sessions.',
      },
      {
        question: 'Why do only some X post links work?',
        answer:
          'The URL must identify one public post that contains native video. Profile pages, search results and posts without video are not media links, and t.co redirects are refused. If the post has several videos, Clipwell processes the first media entry the post exposes.',
      },
      {
        question: 'Can I get a transcript instead of saving the video?',
        answer:
          'Yes. Open the X transcript generator with the same public post link. It loads a timed caption track when X exposes one, or runs Whisper on the audio, then lets you copy the timestamped text or export it as SRT, VTT or TXT.',
      },
    ],
    related: ['twitter-transcript-generator', 'youtube-shorts-downloader', 'instagram-reels-downloader'],
    platforms: ['twitter'],
    relatedGuides: ['how-to-download-youtube-videos-on-iphone', 'how-to-transcribe-a-video-link'],
    primaryCta: { label: 'Open the X (Twitter) downloader', href: '/twitter-video-downloader/' },
    secondaryCta: { label: 'X transcript generator', href: '/twitter-transcript-generator/' },
    dateModified: '2026-12-30',
  },

  'how-to-transcribe-a-video-link': {
    slug: 'how-to-transcribe-a-video-link',
    metaTitle: 'How to Transcribe a Video Link (Free, No App) | Clipwell',
    metaDescription:
      'Turn a public video link into a timestamped transcript with Clipwell. Load captions when the platform exposes them or run Whisper, then copy or export SRT, VTT or TXT.',
    eyebrow: 'Transcription guide',
    breadcrumbLabel: 'Transcribe a video link',
    headline: 'How to transcribe a public video link',
    headlineAccent: 'in your browser.',
    intro: [
      'You do not need to download a video, install a transcription app or create an account to get its spoken words. If the video is public, paste its link into Clipwell, choose the platform or use the general transcribe page, and let the tool either load the platform’s timed captions or transcribe the audio with Whisper.',
      'This guide explains the whole flow, from picking the right public link to reviewing accuracy and exporting SRT, VTT or TXT. It also covers which platforms are supported and what to do when a transcript comes back empty or inaccurate.',
    ],
    glance: [
      'Public video links from any of the seven supported platforms',
      'Platform captions loaded when a timed track is exposed',
      'Whisper speech recognition on Clipwell’s own server',
      'Timestamped text with SRT, VTT and TXT export',
      'No account, payment or third-party transcription API',
    ],
    steps: [
      {
        title: 'Copy one direct public video link',
        body: 'Open the video in its app or browser and use Share > Copy link, or copy the address bar. It must be a single public video, Short, Reel, clip or finished VOD. Profile pages, playlists, live streams, private posts and login-only links are not valid inputs.',
      },
      {
        title: 'Open the right Clipwell transcript page',
        body: 'Use clipwell.net/transcribe/ for any supported platform, or pick a focused page such as YouTube, TikTok, Instagram, Facebook, Twitch, Kick or X (Twitter) transcript generator. Every page runs the same backend; the focused pages pre-select the platform and add tailored help.',
      },
      {
        title: 'Paste the link and press Transcribe',
        body: 'Clipwell validates the link and reads the public media details. No video file is prepared on a text-first page. When the post loads, you see its title, creator, duration, description and the transcript panel.',
      },
      {
        title: 'Load captions or run Whisper',
        body: 'If the transcript panel lists a Platform captions track, choose it and click Load timed captions. Otherwise click Transcribe with AI. Clipwell fetches only the audio needed for the job and runs Whisper on the server, showing progress and the current stage.',
      },
      {
        title: 'Copy the text or export a file',
        body: 'Review the timestamped segments, use Copy text for clean plain text, or download SRT, VTT or TXT for an editor or subtitle workflow. Transcripts are temporary and expire automatically, so save the export if you want to keep it.',
      },
    ],
    sections: [
      {
        heading: 'Platform captions versus Whisper transcription',
        body: [
          'A platform caption track is a timed subtitle file that the source exposes for that video. It might be creator-provided or auto-generated, and Clipwell labels the two separately. When a track is available it loads immediately with its original timings, so it is usually the fastest and most faithful route.',
          'Many public videos expose no timed track at all, and TikTok’s fast resolver does not pass one. In that case Clipwell uses Whisper, which listens to the audio and builds timestamped segments on its own server. There is no paid transcription API, no account and no third-party service receiving the audio.',
        ],
      },
      {
        heading: 'Which page or tool should you use?',
        body: [
          'The general transcribe page accepts public links from YouTube, Instagram, TikTok, Facebook, Twitch, Kick and X (Twitter) without making you choose a platform first. Platform transcript generators do the same job with a pre-selected link validator, focused steps, FAQs and related tools. Dedicated downloader pages also show the transcript panel when you extract a video.',
          'Whichever route you pick, Clipwell handles one public video at a time. Playlists, channels, whole profiles and live broadcasts are out of scope, as are private, age-restricted and DRM-protected videos. If the link does not play in a private browser window without signing in, transcription cannot proceed.',
        ],
      },
      {
        heading: 'Accuracy, music and long recordings',
        body: [
          'Whisper works well on clear speech with one speaker. It is less reliable with music, lyrics, strong accents, overlapping voices, game audio, crowd noise or very short clips. Names, handles, numbers and slang are the most common mistakes. Treat every generated transcript as a draft and listen once before quoting it or publishing it as accessible text.',
          'TikTok videos, music-heavy Reels and silent clips may produce no speech at all. When that happens the panel says no recognisable speech was detected instead of inventing lines. Long videos and multi-hour VODs take proportionally longer, and the server runs one transcription at a time so the queue stays responsive.',
        ],
      },
      {
        heading: 'Privacy, expiry and reuse',
        body: [
          'Clipwell fetches only the audio needed for Whisper, does not keep it after the job finishes and does not build a transcript library. Finished transcripts are temporary and expire automatically. No login or cookies are needed from you on any supported platform.',
          'A transcript is not a licence to republish the underlying video or audio. Use transcription for notes, research, accessibility, translation drafts or content you own or have permission to use. If you quote someone, keep their name and the source link attached.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I transcribe a video link for free?',
        answer:
          'Copy a public video link, paste it into clipwell.net/transcribe/ or a platform transcript page, and press Transcribe. Load a timed caption track if one is listed, or click Transcribe with AI to run Whisper on the audio. Copy the text or export SRT, VTT or TXT. No account or payment is needed.',
      },
      {
        question: 'Which platforms can Clipwell transcribe?',
        answer:
          'Clipwell supports public links from YouTube, Instagram, TikTok, Facebook, Twitch, Kick and X (Twitter). It handles one video, Short, Reel, clip or finished VOD at a time, not playlists, channels, profiles or live streams.',
      },
      {
        question: 'Do I have to download the video before transcribing it?',
        answer:
          'No. The transcript pages are text-first and do not prepare a video file for download. Clipwell reads the public post details and, when Whisper is needed, fetches only the audio. If you also want the video, open the matching platform downloader with the same link.',
      },
      {
        question: 'Why is my transcript empty or inaccurate?',
        answer:
          'If the platform exposed no caption track and Whisper could not find clear speech, the panel reports that no recognisable speech was detected. Music, lyrics, accents, overlapping voices and background noise also cause errors. Review names, numbers and quotes before using the text.',
      },
      {
        question: 'How long does video transcription take?',
        answer:
          'Caption tracks load almost immediately. Whisper jobs depend on the recording length and server load, and long videos or VODs can take several minutes. Only one transcription runs at a time, and the panel shows the current stage and progress.',
      },
      {
        question: 'Can I export a transcript as SRT or VTT?',
        answer:
          'Yes. When a transcript is ready, you can copy plain text or download it as SRT, VTT or TXT. SRT and VTT preserve timestamps for video editors and subtitle tools, while TXT is convenient for notes and summaries.',
      },
      {
        question: 'Can I transcribe a private, age-restricted or live video?',
        answer:
          'No. Clipwell works only with public media that opens without signing in. Private posts, login walls, age gates, DRM-protected media and live broadcasts are not supported, and Clipwell does not accept cookies or credentials.',
      },
    ],
    related: ['video-to-text', 'youtube-transcript-generator', 'twitter-transcript-generator'],
    platforms: ['youtube', 'instagram', 'facebook', 'tiktok', 'twitch', 'kick', 'twitter'],
    relatedGuides: ['how-to-copy-instagram-captions', 'how-to-download-twitch-vods'],
    primaryCta: { label: 'Open the transcribe tool', href: '/transcribe/' },
    secondaryCta: { label: 'Video to text tool', href: '/video-to-text/' },
    dateModified: '2026-12-30',
  },

  'how-to-copy-instagram-captions': {
    slug: 'how-to-copy-instagram-captions',
    metaTitle: 'How to Copy Instagram Captions & Reel Transcripts | Clipwell',
    metaDescription:
      'Copy the written caption from a public Instagram post or turn a Reel into a timestamped transcript. Use Clipwell in a browser, with no Instagram login or app install.',
    eyebrow: 'Instagram captions guide',
    breadcrumbLabel: 'Copy Instagram captions',
    headline: 'How to copy Instagram captions',
    headlineAccent: 'and Reel transcripts.',
    intro: [
      'The phrase "Instagram caption" can mean two different things: the written description under a post, or the timed subtitles and spoken words inside a Reel. Clipwell helps with both without asking for your Instagram login. You can copy the post’s written caption from the results panel, or generate a timestamped transcript of the spoken audio.',
      'This guide separates those jobs so you grab the right text. It covers public posts and Reels, browser steps on phone and desktop, the difference between a post caption and a transcript, and the limits of public-only access.',
    ],
    glance: [
      'Public Instagram posts, Reels and IGTV videos',
      'Written post caption shown in the results panel',
      'Post text copied separately from the spoken transcript',
      'Timed captions loaded when Instagram exposes them',
      'No Instagram login, cookies or app install',
    ],
    steps: [
      {
        title: 'Open the public post or Reel and copy its link',
        body: 'In the Instagram app, tap the three-dot menu on the post or Reel and choose Copy link. On the web, copy the address from the browser bar. /reel/, /p/ and /tv/ links and instagram.com/share/... app links work; profile, story and highlight links do not.',
      },
      {
        title: 'Open the right Clipwell page',
        body: 'For the written caption, open clipwell.net/instagram-video-downloader/ or clipwell.net/instagram-reels-downloader/. For the spoken words, open clipwell.net/instagram-transcript-generator/. No account is needed and Clipwell never asks you to sign in to Instagram.',
      },
      {
        title: 'Paste the link and load the post',
        body: 'Paste the link and press Download or Transcribe. Clipwell follows share links when needed, reads the public post and shows the creator, thumbnail, description and media details. You do not have to download the video file to copy the written caption.',
      },
      {
        title: 'Copy the written caption from the description',
        body: 'Find the Post description section in the results panel and click Copy description. Long captions can be expanded with Show full description before you read them, and the copy action takes the full public text. Skip the download buttons if you only came for the caption.',
      },
      {
        title: 'For Reel subtitles or spoken words, use the transcript panel',
        body: 'On the Instagram transcript generator, load a timed caption track when Instagram lists one under Platform captions. If no track is exposed, click Transcribe with AI to run Whisper on the audio, then copy the text or export SRT, VTT or TXT.',
      },
    ],
    sections: [
      {
        heading: 'Post caption, timed captions and a transcript',
        body: [
          'The post caption is the written description the creator types under the post. Timed captions are subtitle tracks attached to the video, often auto-generated. A transcript is the full spoken text with timestamps, whether it came from those subtitles or from speech recognition.',
          'Clipwell shows the written description in its own block and keeps the transcript panel for timed spoken text. The two are never merged, which matters when a creator writes a short hook while the Reel contains a longer explanation, or when the caption is in a different language from the audio.',
        ],
      },
      {
        heading: 'Copying only the text, without downloading',
        body: [
          'Once Clipwell reads a public post, the description is available straight away with a Copy description button. You can copy it and close the tab without starting a video or audio download. The text is whatever Instagram returned for that public post at extraction time.',
          'Only public posts are readable. Private accounts, close friends posts, stories and highlights need a signed-in session, so Clipwell cannot load them and does not accept Instagram cookies or credentials. Even for your own account, a private post will not load here; copy its caption directly in the Instagram app instead.',
        ],
      },
      {
        heading: 'When Instagram exposes timed captions',
        body: [
          'Some Reels and videos expose timed caption tracks, and Clipwell lists them in the transcript panel with a language and a creator-provided or auto-generated label. Loading a track gives you its original segment timings immediately, without running speech recognition.',
          'Many Reels expose no caption track. In that case Transcribe with AI extracts only the audio and runs Whisper on the server. Music-heavy Reels, lyrics, sound effects and clips with little speech may return inaccurate lines or no speech at all; the panel reports an empty result rather than inventing a transcript.',
        ],
      },
      {
        heading: 'Saving the text and respecting creators',
        body: [
          'Transcripts are temporary and expire automatically, so copy the text or download an SRT, VTT or TXT file if you need to keep it. Audio fetched for Whisper is not retained after the job finishes, and no paid transcription API is involved.',
          'A caption or transcript still belongs to the person who wrote or spoke it. Copy it for notes, accessibility, research or a translation draft, and keep the creator’s name and the source link attached. Republishing a full caption or Reel may need permission, and public visibility alone is not a licence.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I copy the caption from an Instagram post?',
        answer:
          'Copy the public post link, paste it into clipwell.net/instagram-video-downloader/ or clipwell.net/instagram-reels-downloader/, and press Download. Once the post loads, click Copy description in the Post description section. You do not need to download the video.',
      },
      {
        question: 'Can I copy an Instagram caption without downloading the video?',
        answer:
          'Yes. The written caption appears in the results panel as soon as Clipwell reads the public post. Use Copy description and skip the format buttons entirely. No file is saved unless you start a download.',
      },
      {
        question: 'How do I get captions or a transcript from an Instagram Reel?',
        answer:
          'Open clipwell.net/instagram-transcript-generator/ and paste the public Reel link. If Instagram exposes a timed caption track, choose it and click Load timed captions. Otherwise click Transcribe with AI to run Whisper, then copy the text or export SRT, VTT or TXT.',
      },
      {
        question: 'What is the difference between an Instagram caption and a transcript?',
        answer:
          'The caption is the creator’s written description under the post. A transcript is the timed text of what is spoken in the video, taken from subtitle tracks or speech recognition. Clipwell keeps the post description separate from the transcript panel.',
      },
      {
        question: 'Can I copy captions from a private Instagram account or story?',
        answer:
          'No. Private accounts, close friends posts, stories and highlights require a logged-in viewer. Clipwell handles public posts and Reels only and never asks for Instagram cookies or credentials.',
      },
      {
        question: 'Why is the Reel transcript inaccurate or empty?',
        answer:
          'Reels with music, lyrics, little speech or overlapping voices are hard for speech recognition. If the post exposed no caption track and Whisper found no recognisable speech, the panel says so instead of filling in words. Review names, numbers and quotes before using a transcript.',
      },
      {
        question: 'Can I download an Instagram video with its caption attached?',
        answer:
          'Clipwell does not burn captions into the video file. You can save the public video and copy the written post caption separately from the results panel, or generate a timed transcript and export it as SRT or VTT. Captions are not embedded in the MP4 automatically.',
      },
    ],
    related: ['instagram-transcript-generator', 'instagram-reels-downloader', 'instagram-audio-downloader'],
    platforms: ['instagram'],
    relatedGuides: ['how-to-download-instagram-reels', 'how-to-transcribe-a-video-link'],
    primaryCta: { label: 'Open the Instagram downloader', href: '/instagram-video-downloader/' },
    secondaryCta: { label: 'Instagram transcript generator', href: '/instagram-transcript-generator/' },
    dateModified: '2026-12-30',
  },
};

export const GUIDE_SLUGS = Object.keys(GUIDES);

export function guidesForPlatform(platform: PlatformKey): GuideContent[] {
  return GUIDE_SLUGS.map((slug) => GUIDES[slug]).filter((guide) =>
    guide.platforms?.includes(platform),
  );
}

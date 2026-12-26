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
    primaryCta: { label: 'Open the Instagram Reels downloader', href: '/instagram-reels-downloader/' },
    secondaryCta: { label: 'Instagram downloader', href: '/instagram-video-downloader/' },
    dateModified: '2026-12-24',
  },
};

export const GUIDE_SLUGS = Object.keys(GUIDES);

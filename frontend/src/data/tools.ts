import type { PlatformKey } from '../lib/platforms';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolSection {
  heading: string;
  body: string[];
  points?: string[];
}

export interface ToolStep {
  title: string;
  body: string;
}

export interface ToolFeature {
  title: string;
  body: string;
}

export interface ToolContent {
  slug: string;
  platform?: PlatformKey;
  mode: 'download' | 'transcribe';
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  label: string;
  headline: string;
  headlineAccent: string;
  intro: string[];
  glance: string[];
  steps: ToolStep[];
  features: ToolFeature[];
  article: {
    title: string;
    intro: string;
    sections: ToolSection[];
  };
  faqs: ToolFaq[];
  related: string[];
  cardNote: string;
}

export const TOOLS: Record<string, ToolContent> = {
  'youtube-to-mp3': {
    slug: 'youtube-to-mp3',
    platform: 'youtube',
    mode: 'download',
    metaTitle: 'YouTube to MP3 - Audio Downloader | Clipwell',
    metaDescription:
      'Convert a public YouTube video to MP3 or save the original audio track. Paste a link, choose Audio and download. No account, public links only.',
    eyebrow: 'YouTube to MP3',
    label: 'YouTube audio downloader',
    headline: 'Turn a public YouTube link into',
    headlineAccent: 'an audio file.',
    intro: [
      'Clipwell reads a public YouTube link, lists the formats the video actually exposes, and lets you save the audio track on its own. Choose the original audio stream when you want it untouched, or an MP3 conversion when the server can prepare one.',
      'There is no account and no browser extension. Paste a watch, youtu.be or Shorts link and the Audio tab keeps the result to sound only, without keeping the video file on your device.',
    ],
    glance: [
      'Public YouTube videos, Shorts and finished live replays',
      'Original audio in its native format',
      'MP3 conversion at 192 kbps when server-side conversion is available',
      'No account, cookies or browser extension',
      'Audio-only download without saving the video',
    ],
    steps: [
      {
        title: 'Copy the video link',
        body: 'Open the public YouTube video and use Share > Copy link. Standard watch links, youtu.be links and /shorts/ addresses are accepted. Playlists, channels, private videos and members-only posts do not identify a single public video and will be rejected.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell checks that the address is a YouTube media link before contacting the backend. If you paste a link from another platform, the page tells you which downloader handles it instead of failing silently.',
      },
      {
        title: 'Open the Audio tab and pick a format',
        body: 'After extraction, switch to Audio. Original audio downloads the untouched stream; MP3 audio appears when the backend can run the FFmpeg conversion. Choose one and start the download.',
      },
    ],
    features: [
      {
        title: 'Original audio first',
        body: 'The source audio stream is offered in its native format without re-encoding, so nothing is lost to an extra conversion step.',
      },
      {
        title: 'Real MP3 conversion',
        body: 'When the backend has FFmpeg available, an MP3 option is generated at 192 kbps. It is labelled as converted because that is exactly what happens.',
      },
      {
        title: 'Formats from the source',
        body: 'Only streams YouTube publishes for that video are listed. If the source has a single audio rendition, that is the only audio option you will see.',
      },
      {
        title: 'No sign-in needed',
        body: 'Clipwell never asks for Google credentials, cookies or an account. It works with public links only and says so when a video is gated.',
      },
    ],
    article: {
      title: 'What YouTube to MP3 actually means on Clipwell',
      intro:
        'A YouTube link carries several streams, not one. The audio you get depends on what YouTube publishes for that video and whether the server can convert it to MP3.',
      sections: [
        {
          heading: 'Original audio vs. MP3',
          body: [
            'The Original audio option downloads the best audio-only stream YouTube exposes for the video. Depending on the source, that may be M4A, Opus or WebM. Nothing is re-encoded, which makes it the highest-fidelity choice if your player or editor supports the format.',
            'The MP3 option is a real conversion performed with FFmpeg at 192 kbps. It is convenient for players and editors that expect MP3, but it is still a re-encode. Pick it when compatibility matters more than keeping the native stream.',
          ],
        },
        {
          heading: 'Why some videos have no audio option',
          body: [
            'Audio options come from the public formats YouTube returns. A video that is private, region-restricted, age-gated, members-only or still live may not expose a usable audio stream. In that case Clipwell reports the problem instead of producing a broken file.',
            'Shorts and finished live replays behave like normal videos when YouTube publishes a completed stream for them. Playlists do not: paste the link to the individual video.',
          ],
        },
        {
          heading: 'Rights and limits',
          body: [
            'Downloading audio from a video you own, created or have permission to use is the intended use. Public visibility does not make a song or a voice recording royalty-free. Music rights, performer rights and YouTube terms still apply when you reuse the file.',
            'Clipwell is not a YouTube Music client and does not sign in. It works only with public video links that play without an account.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I convert a YouTube video to MP3?',
        answer:
          'Copy the public video link, paste it into the field above and press Download. Once the formats load, open the Audio tab, choose MP3 audio when it is offered (or Original audio otherwise) and start the download. The MP3 option appears when server-side FFmpeg conversion is available.',
      },
      {
        question: 'Is the original audio better than MP3?',
        answer:
          'Original audio is the untouched stream YouTube exposes, so it avoids re-encoding. MP3 is converted at 192 kbps for compatibility with players and editors that expect an MP3 file. Both come from the same source audio.',
      },
      {
        question: 'Does it work with YouTube Shorts?',
        answer:
          'Yes, when the Short is public and YouTube exposes an audio stream for it. Paste the Shorts link the same way as a watch link and open the Audio tab after extraction.',
      },
      {
        question: 'Can I download audio from private or age-restricted videos?',
        answer:
          'No. Private, members-only, age-restricted and login-gated videos are outside what Clipwell can access. It does not accept Google credentials or cookies and does not attempt to bypass restrictions.',
      },
      {
        question: 'Is downloading YouTube audio legal?',
        answer:
          'It depends on the video and how you use the file. Save your own videos or media you have permission to use. Public visibility does not grant reuse rights, so do not redistribute music or someone else is recording without a licence or a valid legal exception.',
      },
    ],
    related: ['youtube-shorts-downloader', 'youtube-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Save the original audio track or convert a public YouTube video to MP3.',
  },

  'tiktok-to-mp3': {
    slug: 'tiktok-to-mp3',
    platform: 'tiktok',
    mode: 'download',
    metaTitle: 'TikTok to MP3 - Sound & Audio Downloader | Clipwell',
    metaDescription:
      'Save the audio from a public TikTok video as an original audio file or MP3. Paste a TikTok link, choose Audio and download. Public links only.',
    eyebrow: 'TikTok to MP3',
    label: 'TikTok audio downloader',
    headline: 'Keep the sound from a public TikTok',
    headlineAccent: 'as an audio file.',
    intro: [
      'Clipwell takes a public TikTok link, reads the media TikTok exposes, and offers an audio-only option when a usable sound stream is available. You can keep the original audio or choose an MP3 conversion when the server can prepare one.',
      'Short share links work the same way as full creator/video addresses. No account is needed, and Clipwell does not remove watermarks or sign in to private posts.',
    ],
    glance: [
      'Public TikTok videos and short share links',
      'Original audio in its native format when TikTok exposes it',
      'MP3 conversion when server-side conversion is available',
      'No account, cookies or watermark removal',
      'Music licensing still applies to any saved sound',
    ],
    steps: [
      {
        title: 'Copy the TikTok post link',
        body: 'Open the public video in TikTok and choose Share > Copy link, or copy the address from a browser. Full creator/video URLs and short vm.tiktok.com or /t/ share links are handled. Profile pages, hashtag pages and photo slideshows are not single video posts.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell checks that the address is a TikTok media link before contacting the backend. Short share links are followed to the public post automatically.',
      },
      {
        title: 'Open the Audio tab and pick a format',
        body: 'Once the post is extracted, switch to Audio. Choose Original audio for the native stream, or MP3 audio when conversion is available, then start the download.',
      },
    ],
    features: [
      {
        title: 'Audio-only options',
        body: 'When TikTok exposes a usable audio stream, Clipwell lists it separately so you do not have to save the video to get the sound.',
      },
      {
        title: 'Honest format labels',
        body: 'Original audio and MP3 audio are shown as different options because they are different files. The page never pretends a converted MP3 is the platform source.',
      },
      {
        title: 'Short share links supported',
        body: 'Common vm.tiktok.com and /t/ share links are resolved to the public post, so copying from the app is enough.',
      },
      {
        title: 'Public links only',
        body: 'Private videos, friends-only posts and login walls are not supported. Clipwell does not accept cookies or credentials.',
      },
    ],
    article: {
      title: 'TikTok sounds, audio streams and what the downloader can return',
      intro:
        'TikTok is built around music and short sounds, but the file you get still depends on what the platform exposes for that specific public post.',
      sections: [
        {
          heading: 'Where TikTok audio comes from',
          body: [
            'For most public videos, TikTok serves a video stream that carries the sound. When a separate audio rendition is available, Clipwell offers it as Original audio in its native format. If server-side FFmpeg is available, it can also prepare an MP3 conversion.',
            'Not every post exposes the same options. A video with only a combined stream may still produce an audio-only export, but the list always reflects the source rather than a fixed menu.',
          ],
        },
        {
          heading: 'What Clipwell does not do',
          body: [
            'Clipwell does not remove the TikTok watermark, does not download photo slideshows as video and does not access private or friends-only posts. It also cannot sign in to a TikTok account.',
            'Some links copied in the app are share links that expire or lead to a login wall. If a share link no longer resolves to a public post, copy a fresh link from the post itself.',
          ],
        },
        {
          heading: 'Reusing a saved sound',
          body: [
            'A TikTok video often uses a licensed music track or another creator is sound. Being able to save the audio does not make it royalty-free or safe to upload elsewhere. Check the licence and TikTok terms before reusing it.',
            'Save your own videos or audio you have permission to use. Public visibility does not grant reuse rights.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I save TikTok audio as MP3?',
        answer:
          'Copy the public TikTok post link, paste it above and press Download. After extraction, open the Audio tab and choose MP3 audio when it is offered, or Original audio otherwise, then start the download.',
      },
      {
        question: 'Why is there only an Original audio option sometimes?',
        answer:
          'The MP3 option is generated by server-side conversion with FFmpeg. If that conversion is not available for a request, Clipwell still offers the original audio stream TikTok exposes rather than inventing a format.',
      },
      {
        question: 'Can I download the sound from a private TikTok?',
        answer:
          'No. Private videos, friends-only posts and login-gated content are not supported. Clipwell does not accept TikTok cookies or credentials.',
      },
      {
        question: 'Does Clipwell remove the TikTok watermark?',
        answer:
          'No. Clipwell does not offer watermark removal or promise an unwatermarked file. It returns the public media as TikTok serves it, and removing attribution can raise copyright and platform-terms issues.',
      },
      {
        question: 'Can I reuse a TikTok sound in my own video?',
        answer:
          'Only if you have the right to use it. Many TikTok sounds contain licensed music or another creator is audio. Saving the file does not grant a licence, so check the rights and TikTok terms first.',
      },
    ],
    related: ['youtube-to-mp3', 'instagram-reels-downloader', 'youtube-shorts-downloader'],
    cardNote: 'Save the sound from a public TikTok video as original audio or MP3.',
  },

  'youtube-shorts-downloader': {
    slug: 'youtube-shorts-downloader',
    platform: 'youtube',
    mode: 'download',
    metaTitle: 'YouTube Shorts Downloader | Clipwell',
    metaDescription:
      'Download public YouTube Shorts in the resolutions YouTube exposes. Paste a Shorts link, choose a format and save. No login, public links only.',
    eyebrow: 'YouTube Shorts downloader',
    label: 'Shorts downloader',
    headline: 'Save public YouTube Shorts',
    headlineAccent: 'in the formats they expose.',
    intro: [
      'Paste a public YouTube Shorts link and Clipwell reads the available video, audio and caption options from YouTube. You can save the Short as an MP4 in the resolutions the platform actually provides, without installing an extension.',
      'Shorts, standard videos and finished live replays share the same extractor. If a Short only has a single rendition, the results panel shows that instead of offering labels the source does not support.',
    ],
    glance: [
      'Public YouTube Shorts links',
      'MP4 downloads in the resolutions YouTube provides',
      'Audio and caption options when the Short exposes them',
      'No account, browser extension or cookies',
      'Links from other platforms are redirected to the right tool',
    ],
    steps: [
      {
        title: 'Copy the Shorts link',
        body: 'Open the public Short in the YouTube app or on the web and choose Share > Copy link. Links take the form youtube.com/shorts/ followed by a short code. A channel page or the Shorts shelf as a whole is not a single video link.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell validates the YouTube address before contacting the backend. You can also paste the full link with extra parameters; the video identifier is extracted from it.',
      },
      {
        title: 'Pick a real format and save',
        body: 'The results panel lists only the streams YouTube returned for that Short. Choose a video quality, or an audio option when you only need sound, then start the download.',
      },
    ],
    features: [
      {
        title: 'Shorts links handled directly',
        body: 'A youtube.com/shorts/ address is recognised as a YouTube video link without any manual conversion to a watch URL.',
      },
      {
        title: 'Real resolutions only',
        body: 'The download menu is built from the actual streams YouTube exposes. Clipwell does not upscale a smaller source or invent a 4K option.',
      },
      {
        title: 'Audio and captions when available',
        body: 'If the Short has a usable audio stream or caption track, those show up as separate options in the results panel.',
      },
      {
        title: 'No extension needed',
        body: 'Everything happens on this page with a public link. No Google sign-in, cookies or third-party extension required.',
      },
    ],
    article: {
      title: 'Shorts are short videos with the same rules as the rest of YouTube',
      intro:
        'A Shorts link looks different from a watch link, but behind the scenes it points at a finished video with its own streams. That makes downloading one mostly a question of copying the right link.',
      sections: [
        {
          heading: 'What counts as a Shorts link',
          body: [
            'The standard form is youtube.com/shorts/<id>. The same video may also open under a watch URL if you share it differently. Either form works as long as it points to one public Short.',
            'Channel-level Shorts tabs and playlists do not identify a single video. Open the Short you want first, then copy its link from the share menu.',
          ],
        },
        {
          heading: 'Formats, audio and captions',
          body: [
            'Shorts are often published in vertical resolutions and can have a single rendition or a few. Clipwell lists whatever YouTube returns for that video, including the file size estimate when supplied.',
            'For sound-only use, switch to the Audio tab after extraction. If the Short uses another creator is music or a licensed track, the same rights limits apply as for any other video on the platform.',
          ],
        },
        {
          heading: 'Public links and permissions',
          body: [
            'Private, members-only, age-restricted and still-live Shorts are not supported. Clipwell does not sign in or accept cookies.',
            'Save your own Shorts or videos you have permission to use. Public visibility does not grant reuse rights for someone else is footage or music.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download a YouTube Short?',
        answer:
          'Open the public Short, tap Share > Copy link, paste the link above and press Download. Once the formats are listed, pick the video quality you want and save the file. No extension or account is needed.',
      },
      {
        question: 'Can I download Shorts in 1080p or 4K?',
        answer:
          'Only if YouTube exposes a 1080p or higher stream for that Short. Many Shorts are uploaded or served in vertical resolutions like 720p or 1080x1920. Clipwell lists the actual options rather than offering a quality label the source does not have.',
      },
      {
        question: 'Do Shorts downloads include audio?',
        answer:
          'Yes, when the Short has an audio stream, which is the normal case. An audio-only option also appears in the Audio tab when YouTube exposes a usable audio stream.',
      },
      {
        question: 'Can I download a whole Shorts shelf or channel?',
        answer:
          'No. Clipwell works on one public video link at a time. Open the individual Short, copy its link and download it on its own.',
      },
      {
        question: 'Are private or members-only Shorts supported?',
        answer:
          'No. Private, members-only, age-restricted and login-gated content is outside the public scope of the tool. Clipwell does not accept Google credentials or cookies.',
      },
    ],
    related: ['youtube-to-mp3', 'youtube-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Download public YouTube Shorts in the available resolutions.',
  },

  'instagram-reels-downloader': {
    slug: 'instagram-reels-downloader',
    platform: 'instagram',
    mode: 'download',
    metaTitle: 'Instagram Reels Downloader | Clipwell',
    metaDescription:
      'Download public Instagram Reels in the quality Instagram exposes. Paste a Reel or share link, pick a format and save. No login required.',
    eyebrow: 'Instagram Reels downloader',
    label: 'Reels downloader',
    headline: 'Save public Instagram Reels',
    headlineAccent: 'without signing in.',
    intro: [
      'Clipwell takes a public Instagram Reel, feed video or IGTV link and reads the formats Instagram exposes. You can download the video in the quality the platform serves, without an account, cookies or a browser extension.',
      'Both direct post links and the newer instagram.com/share/ links can be pasted as they are. Clipwell follows the share link to the public post and reports what is actually available.',
    ],
    glance: [
      'Public Instagram Reels, feed videos and IGTV',
      'MP4 downloads in the quality Instagram exposes',
      'Caption tracks when the Reel provides a subtitle file',
      'Share links followed to the public post',
      'No login, cookies or watermark removal',
    ],
    steps: [
      {
        title: 'Copy the Reel link',
        body: 'Open the public Reel, tap the three-dot menu and choose Copy link. Reel URLs usually look like instagram.com/reel/ followed by a short code. App share links (instagram.com/share/...) also work and are resolved for you. Profile, story and highlight links are not single public videos.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell confirms the link is an Instagram media address before contacting the backend. If you paste a link from another platform, you get a suggestion for the matching downloader.',
      },
      {
        title: 'Pick a format and save',
        body: 'The results panel lists the streams Instagram returned for that post. Choose the available quality, or an audio option when one is exposed, then start the download.',
      },
    ],
    features: [
      {
        title: 'Reels, feed videos and IGTV in one place',
        body: 'The extractor follows the post type instead of asking you to pick a separate mode. A public Reel and a longer feed video use the same input.',
      },
      {
        title: 'Share links resolved',
        body: 'If the Instagram app gave you an instagram.com/share/ address, paste it as-is. Clipwell follows the redirect to the post. If the share link has expired, copy the link from the post directly.',
      },
      {
        title: 'Captions when Instagram offers them',
        body: 'Video captions can be loaded as readable text and exported as SRT or TXT when the Reel exposes a subtitle track. The post description can be copied separately.',
      },
      {
        title: 'Audio options when available',
        body: 'If the Reel has a usable audio stream, Clipwell can offer an audio-only download alongside the video options.',
      },
    ],
    article: {
      title: 'Reels links, quality and captions: what to expect',
      intro:
        'Most failed Instagram downloads start with the wrong link. Instagram has profile, post, story and share URLs, and only some of them identify one public video.',
      sections: [
        {
          heading: 'Which Instagram link to copy',
          body: [
            'A public Reel address includes a short post code after /reel/, /reels/ or /p/. Feed videos may use /p/ or /tv/. The Copy link action in the app is the most reliable way to get the right address.',
            'A profile link does not say which video you mean, and a story may only be visible to a signed-in viewer. Clipwell works on one public post at a time, so open the Reel itself before copying.',
          ],
        },
        {
          heading: 'Why a Reel may have only one quality',
          body: [
            'Instagram controls which renditions it publishes for each post. Some Reels are served in a single resolution and others expose a few. Clipwell reads the public formats and builds the menu from those entries.',
            'It does not upscale a 720p source or relabel a re-encoded stream as original. For many Reels, one honest MP4 is the correct result.',
          ],
        },
        {
          heading: 'Captions are not the post caption',
          body: [
            'The post caption is the text the creator wrote under the Reel. Video captions are timed subtitles attached to the video. Clipwell keeps them separate so you can copy the description without confusing it with a transcript.',
            'Instagram does not provide captions for every Reel, so the caption panel stays empty when no track exists rather than inventing text.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download an Instagram Reel?',
        answer:
          'Open the public Reel, tap the three-dot menu and choose Copy link. Paste that link above and press Download. When the formats load, pick the available quality and save the file. No Instagram login is required.',
      },
      {
        question: 'Can I download Reels without logging in?',
        answer:
          'Yes. Clipwell does not ask for an Instagram account, and the Reel itself must be public. Private accounts, close friends posts, stories and login-only Reels are not supported.',
      },
      {
        question: 'Can I download an Instagram Reel with captions?',
        answer:
          'You can always copy the post description when it is public. If Instagram exposes timed subtitle tracks for the Reel, Clipwell can load them and export SRT or plain text. Captions are not available on every post.',
      },
      {
        question: 'Why is the Reel quality lower than expected?',
        answer:
          'Instagram decides which renditions to publish for each post. Clipwell lists those renditions as they are and does not upscale or fabricate a higher resolution.',
      },
      {
        question: 'Does Clipwell remove the Instagram watermark?',
        answer:
          'No. Clipwell downloads the public video as Instagram serves it. It does not strip attribution or offer watermark removal.',
      },
    ],
    related: ['tiktok-to-mp3', 'youtube-shorts-downloader', 'video-to-text'],
    cardNote: 'Download public Instagram Reels without logging in.',
  },

  'youtube-transcript-generator': {
    slug: 'youtube-transcript-generator',
    platform: 'youtube',
    mode: 'transcribe',
    metaTitle: 'YouTube Transcript Generator | Clipwell',
    metaDescription:
      'Get a timestamped transcript from a public YouTube video. Load creator captions or transcribe with Whisper, then export SRT, VTT or TXT.',
    eyebrow: 'YouTube transcript generator',
    label: 'Transcript generator',
    headline: 'Turn a public YouTube video into',
    headlineAccent: 'a timestamped transcript.',
    intro: [
      'Paste a public YouTube link and Clipwell returns the words with timestamps. If the creator published timed captions, they load straight away; if not, the audio is transcribed with Whisper on the server.',
      'This page is built for text only. No video file is prepared, so you can work through a long video or finished replay without waiting for a full download.',
    ],
    glance: [
      'Public YouTube videos, Shorts and finished replays',
      'Creator captions loaded when published',
      'Local Whisper transcription as a fallback',
      'Timestamped segments with SRT, VTT and TXT export',
      'Text only — no video download on this page',
    ],
    steps: [
      {
        title: 'Paste the YouTube video link',
        body: 'Use a standard watch link, youtu.be link or Shorts address that points to a finished public video. Live broadcasts and private or members-only videos are not supported.',
      },
      {
        title: 'Use captions or transcribe the audio',
        body: 'If YouTube exposes timed captions for the video, they are loaded directly with their published timings. Otherwise Clipwell downloads only the audio and runs Whisper to build timestamped segments.',
      },
      {
        title: 'Review and export',
        body: 'Read the transcript with timestamps, copy the plain text for notes or summaries, or download it as SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Creator captions first',
        body: 'When the video has published timed captions, Clipwell uses them directly and keeps the original timings.',
      },
      {
        title: 'Whisper fallback',
        body: 'No captions? Whisper transcribes the audio on the server without a paid API or a separate account.',
      },
      {
        title: 'Timestamps kept',
        body: 'Every segment keeps its start and end time so the text can be matched back to the video.',
      },
      {
        title: 'SRT, VTT and TXT',
        body: 'Export subtitles for an editor or plain text for notes, search and summaries in one click.',
      },
    ],
    article: {
      title: 'Getting a YouTube transcript: captions, Whisper and accuracy',
      intro:
        'There are two ways to turn a YouTube video into text: use the captions the creator or YouTube published, or generate a transcript from the audio. Clipwell tries the first and falls back to the second.',
      sections: [
        {
          heading: 'Published captions vs. generated transcripts',
          body: [
            'Timed captions are attached to the video as a separate track. When they exist, they usually preserve the creator is punctuation and timing, so they are the fastest and often the most accurate option.',
            'Many videos have no caption track at all. In that case Clipwell extracts the audio and runs Whisper locally on the server to produce timestamped segments.',
          ],
        },
        {
          heading: 'What Whisper handles well, and where it slips',
          body: [
            'Whisper is strong on clear speech, but names, numbers, accents, technical jargon and overlapping speakers can be wrong. Music lyrics and background noise make errors more likely.',
            'Treat a generated transcript as a careful draft. Review anything you plan to quote, publish or use as an accessibility transcript.',
          ],
        },
        {
          heading: 'Privacy and retention',
          body: [
            'Clipwell does not build a transcript library. Transcripts are held temporarily and expire automatically, and the extracted audio is not kept after the job finishes.',
            'No Google sign-in is involved and no YouTube cookies are used. The page only reads public video metadata and captions.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from a YouTube video?',
        answer:
          'Copy the public video link, paste it above and press Transcribe. Clipwell loads the published captions when they exist or transcribes the audio with Whisper otherwise. The result is shown with timestamps and can be copied or exported.',
      },
      {
        question: 'Is the YouTube transcript generator free?',
        answer:
          'Yes. No account or payment is required. Long videos take proportionally longer to transcribe on the server, and only one transcription runs at a time to keep the service responsive.',
      },
      {
        question: 'Can I download the transcript as SRT or VTT?',
        answer:
          'Yes. Transcripts can be exported as SRT, VTT or plain TXT. SRT and VTT include the timestamps, while TXT gives you clean text for notes or summaries.',
      },
      {
        question: 'Why is the transcript missing words or getting names wrong?',
        answer:
          'Generated transcripts rely on speech recognition, so names, numbers, accents, music and overlapping speakers can be misheard. Published creator captions are usually more accurate when they exist. Review the text before quoting it.',
      },
      {
        question: 'Does it work with YouTube Shorts?',
        answer:
          'Yes, for public finished Shorts. Short speech clips may have no caption track, in which case Whisper transcribes the audio instead.',
      },
      {
        question: 'Are my transcripts stored?',
        answer:
          'No. Transcripts are held in temporary memory and expire automatically. Clipwell does not keep a transcript library or retain the audio after the job finishes.',
      },
    ],
    related: ['video-to-text', 'youtube-to-mp3', 'youtube-shorts-downloader'],
    cardNote: 'Generate a timestamped transcript from a public YouTube video.',
  },

  'video-to-text': {
    slug: 'video-to-text',
    mode: 'transcribe',
    metaTitle: 'Video to Text - Free Video Transcription | Clipwell',
    metaDescription:
      'Convert a public video or audio link into text with timestamps. Load creator captions or transcribe with Whisper and export SRT, VTT or TXT.',
    eyebrow: 'Video to text',
    label: 'Video transcription',
    headline: 'Turn a public video into',
    headlineAccent: 'text you can use.',
    intro: [
      'Paste a public video link from YouTube, TikTok, Instagram, Facebook, Twitch, Kick or X and Clipwell turns it into timestamped text. Creator captions are used when they exist; otherwise Whisper transcribes the audio on the server.',
      'It is a text-first workflow: no video file is prepared, and the transcript can be copied as plain text or exported as SRT, VTT or TXT for notes, subtitles or summaries.',
    ],
    glance: [
      'Public videos from seven supported platforms',
      'Creator captions when the platform publishes them',
      'Whisper transcription for videos without captions',
      'Timestamped text with SRT, VTT and TXT export',
      'Text-only page — no video download',
    ],
    steps: [
      {
        title: 'Paste a public video link',
        body: 'Use a finished public video, VOD, reel or clip from any supported platform. Live broadcasts, private posts and login-gated media are not supported.',
      },
      {
        title: 'Load captions or transcribe the audio',
        body: 'If the platform exposes timed captions, Clipwell loads them directly. Otherwise it downloads only the audio needed and runs Whisper to build timestamped segments.',
      },
      {
        title: 'Copy or export the text',
        body: 'Read the transcript with timestamps, copy the plain text into your notes or download the result as SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Works across platforms',
        body: 'The same flow handles YouTube, TikTok, Instagram, Facebook, Twitch, Kick and X links without separate tools.',
      },
      {
        title: 'Captions before transcription',
        body: 'Published timed captions are preferred because they are faster and usually closer to what the creator intended.',
      },
      {
        title: 'Useful exports',
        body: 'Plain text for notes and summaries, SRT or VTT when you need timed subtitle files.',
      },
      {
        title: 'No paid transcript API',
        body: 'Whisper runs on the server when captions are missing. There is no account and no third-party transcription service in the loop.',
      },
    ],
    article: {
      title: 'Video to text, without uploading a file',
      intro:
        'Turning a video into text used to mean uploading a large file to a transcription service. Clipwell works from the public link instead, which is faster for long videos and avoids preparing a download.',
      sections: [
        {
          heading: 'What video-to-text is useful for',
          body: [
            'A timestamped transcript is handy for personal notes, quoting a talk, searching a long stream, drafting a summary or building subtitles. Because the output keeps start and end times, you can jump back to the exact moment behind any line.',
            'It is not a translation tool and it does not create a visual description of the video. It only converts speech or existing captions into text.',
          ],
        },
        {
          heading: 'Captions vs. speech recognition',
          body: [
            'When a platform publishes timed captions, Clipwell loads them directly. They are usually more accurate for names and punctuation because a human or the platform prepared them.',
            'When no caption track exists, Whisper transcribes the audio. It handles clear speech well but can mishear accents, names, numbers, music and overlapping speakers. Treat the result as a draft before publishing it.',
          ],
        },
        {
          heading: 'What happens to your link and audio',
          body: [
            'Clipwell reads public metadata for the link, then either loads the caption track or extracts only the audio required for transcription. The finished video is not offered on this page.',
            'Transcripts are held temporarily and expire automatically. The audio is not kept after the job finishes and no transcript library is built.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I convert a video to text?',
        answer:
          'Copy the link to a public video, paste it above and press Transcribe. Clipwell loads published captions when available or transcribes the audio with Whisper otherwise, then shows the timestamped text ready to copy or export.',
      },
      {
        question: 'Which platforms are supported?',
        answer:
          'YouTube, TikTok, Instagram, Facebook, Twitch, Kick and X. The link must point at a finished public video, VOD, reel or clip. Live broadcasts are not supported.',
      },
      {
        question: 'Is video transcription free?',
        answer:
          'Yes. There is no account or payment. Long videos take proportionally longer to transcribe, and only one transcription runs at a time to keep the server responsive.',
      },
      {
        question: 'Can I get timestamps and subtitle files?',
        answer:
          'Yes. Every transcript keeps timestamped segments and can be exported as SRT, VTT or plain TXT. SRT and VTT are useful for editors and subtitle tools, while TXT is convenient for notes and summaries.',
      },
      {
        question: 'Can I transcribe a live stream?',
        answer:
          'No. A live broadcast has no finished audio or caption file to process. Wait for the replay or VOD and use that link instead.',
      },
      {
        question: 'How accurate is the transcript?',
        answer:
          'Published creator captions are usually the most accurate. Whisper is strong on clear speech but can get names, numbers, accents and overlapping speakers wrong. Review anything you plan to quote or publish.',
      },
    ],
    related: ['youtube-transcript-generator', 'youtube-to-mp3', 'instagram-reels-downloader'],
    cardNote: 'Convert a public video link into a timestamped text transcript.',
  },
};

export const TOOL_SLUGS = Object.keys(TOOLS);

export function toolsForPlatform(platform: PlatformKey): ToolContent[] {
  return TOOL_SLUGS.map((slug) => TOOLS[slug]).filter((tool) => tool.platform === platform);
}

export function relatedTools(slugs: readonly string[]): ToolContent[] {
  return slugs.map((slug) => TOOLS[slug]).filter((tool): tool is ToolContent => Boolean(tool));
}

// Guides for people who need music on a video. build-pages.mjs writes them into public/guides/.
// Prices and rules were read on the linked pages on December 30, 2026. The numbers about our own page and the ffmpeg command are measured (agent-tools/新产品/自然流/十篇-1230/sound-test.mjs).
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), pre = (s) => `<pre>${esc(s.trim())}</pre>`;
const table = (head, rows) => `<div class="wide"><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>\n${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n")}</table></div>`;
export const MUSIC_DAY = "2026-12-30";
// The word after from= is counted on arrival and put on the payment (src/usage.js).
const go = (word, label) => `<div class="go"><a class="btn" href="/sound-check?from=${word}">${label}</a><p class="small">39 tracks. Listening is free, saving is $9 once for every video you make. All of it back within 14 days if it does not work for you.</p></div>`;
export const GO = `.go{margin:22px 0 8px;padding:22px 24px;background:var(--card);border-radius:14px;box-shadow:0 0 0 1px var(--line)}.go p{margin:12px 0 0}`;

export const MUSIC = [
["royalty-free-music-pay-once", "Royalty-free music with a one-time fee: what each one costs", "Music for videos without a subscription. Prices per track and per bundle, read on December 30, 2026, what one payment covers, and when a subscription is the better buy.", `
<p><b>You can pay once per track, once per bundle, or once for good.</b> At Foximusic one track for business videos is $29 and 25 tracks are $149. On our own page it is $9 once for every video you make, but from only 39 tracks. If you publish several videos a week, a subscription with a big library is usually the better buy.</p>
${go("once", "Hear 39 tracks on your video")}
<h2>What you get for one payment</h2>
${table(["Seller", "You pay once for", "Price", "For business videos and ads"], [
[`<a href="https://www.foximusic.com/licensing/" rel="nofollow">Foximusic</a>, Basic`, "1, 3, 10 or 25 tracks", "$12, $24, $59 or $99", "No ads or sponsored posts. One channel on each platform"],
[`<a href="https://www.foximusic.com/licensing/" rel="nofollow">Foximusic</a>, Standard`, "1, 3, 10 or 25 tracks", "$29, $59, $99 or $149", "Yes, also for clients"],
[`<a href="https://www.playonloop.com/music-licensing/" rel="nofollow">PlayOnLoop</a>`, "One track, for good", "Not on its license page", "Regular license, or Extended if you sell the thing the music is in"],
[`<a href="https://duendesounds.com/royalty-free-music-without-subscription/" rel="nofollow">Duende Sounds</a>`, "One album, or the whole catalog", "Not on the page we read", "See its license"],
[`<a href="/sound-check?from=once">Sound Check</a>, ours`, "39 tracks, on every video you make", "$9", "Yes, no credit needed"]])}
<p>We read these pages on December 30, 2026. We did not buy from the others.</p>
<h2>What to check before you pay</h2>
<ul><li><b>How many videos.</b> "One-time" can mean one track in one project. Look for the word project in the license.</li>
<li><b>Ads and client work.</b> The cheapest license often leaves them out, as Foximusic's Basic one does.</li>
<li><b>Refunds.</b> Foximusic gives the money back within 14 days if you have not downloaded anything. We give it back within 14 days, also when you have already saved a video.</li>
<li><b>Claims.</b> Even paid music can be flagged by a platform's robot. Keep the license or the source list, because that is what you send them. Nobody can honestly promise it never happens, and we do not.</li></ul>
<h2>Why ours is $9</h2>
<p>The music itself is free. Kevin MacLeod, Bryan Teoh and Komiku wrote it and gave up their rights to it (CC0), so you could collect the files and cut them yourself. <a href="/sound-check/music.txt">Here is the list</a>. You pay for hearing each track on your own video, and for getting it back at the right length.</p>
<p>That second part is what takes time by hand. We cut all 39 tracks to five lengths on December 30, 2026:</p>
${table(["Length of the video", "Tracks that play in one piece", "Tracks with a cut inside"], [["15 seconds", "18", "21"], ["30 seconds", "11", "28"], ["60 seconds", "5", "34"], ["3 minutes", "0", "39"]])}
<p>At every length, 31 of the 39 finish with their own ending. The other 8 fade out over 1.6 seconds.</p>
<h2>When a subscription is better</h2>
<ul><li>You publish every week and need a different mood each time. 39 tracks run out quickly.</li>
<li>You need songs with singing, or a sound that is in fashion right now. We have neither.</li>
<li>You want thousands of tracks to choose from. Epidemic Sound sells that by the month. If you cancel, you have it until the plan ends, so ask first what happens to videos you make later.</li></ul>
<p>Posting only from your own personal account? The music inside TikTok and Instagram is free. <a href="/guides/business-account-music">A business account is a different matter</a>.</p>`],

["add-music-to-loom-video", "How to add background music to a Loom video", "Loom has no music button. Two ways that work, which Loom plans let you download the video, and a free command that turns the music down while you talk.", `
<p><b>Loom cannot add music to a finished recording.</b> Download the video as an MP4, put music on it somewhere else, and share the new file. Downloading needs a paid Loom plan: on Starter Free the button is missing.</p>
${go("loom", "Hear music on my recording")}
<p>There you open the MP4, press a track and hear it under your voice. The video stays on your computer.</p>
<h2>Can your Loom plan download?</h2>
${table(["Loom plan", "Download as MP4"], [["Starter Free", "No"], ["Business, Business + AI", "Yes, for admins and creators"], ["Enterprise", "Yes, if the workspace has not turned it off"], ["Creator Lite, on any plan", "No"]])}
<p>From <a href="https://support.atlassian.com/loom/docs/download-your-loom-video/">Loom's help page</a>, read on December 30, 2026. Editing with music has been <a href="https://jira.atlassian.com/browse/LOOM-195">a feature request</a> for a while, and it is still collecting votes.</p>
<h2>On the free plan</h2>
<ul><li><b>Play the music while you record.</b> Turn on system audio in the Loom desktop app and start a track before you talk. It works, but voice and music are then one sound: you cannot turn the music down later. Do not use a song from Spotify for a video that customers will see.</li>
<li><b>Record without Loom.</b> On a Mac press Shift, Command and 5. On Windows use the Snipping Tool. You get a file straight away, and any of the ways below work with it.</li></ul>
<h2>How loud should the music be?</h2>
<p>Quiet while you talk, louder in the pauses. We tried it on December 30, 2026 with a 27-second screen recording with a voice and one silent gap of three seconds. Both ways below do it by themselves:</p>
${table(["Way", "Music while talking", "Music in the gap", "Voice"], [["Our page, track Arpent", "-28 dB", "-19 dB", "-19 dB"], ["The free command below, same track", "-41 dB", "-27 dB", "-19 dB"]])}
<h2>The free way, with one command</h2>
<p>If you have ffmpeg and a music file you are allowed to use:</p>
${pre(`ffmpeg -i loom.mp4 -stream_loop -1 -i music.mp3 -filter_complex "[0:a]asplit[v][k];[1:a]volume=0.3[m];[m][k]sidechaincompress=threshold=0.02:ratio=4:attack=50:release=800[d];[v][d]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9[a]" -map 0:v -map "[a]" -c:v copy -shortest loom-music.mp4`)}
<p>We ran it with ffmpeg 9.0.2. The picture is copied and the length stayed the same. Change <code>volume=0.3</code> to make the music louder or softer. It repeats the track and stops it where the video stops, so the music ends in the middle of a phrase. Our page cuts it so that it comes to an end.</p>
<h2>Which music fits a walkthrough</h2>
<p>Something even, with no melody that competes with you. Of our 39 tracks, 6 are in the group for playing under a voice and 8 in the one for products and tech. For a customer video use music that is cleared for business: <a href="/guides/royalty-free-music-pay-once">what that costs when you pay once</a>.</p>
<h2>Clicks and typing too?</h2>
<p>A second free command <a href="/guides/add-sound-effects-to-silent-video">puts sounds on the clicks and cuts</a> of a screen recording.</p>`],

["business-account-music", "Can a business use trending music on Instagram and TikTok?", "Mostly no. Instagram's licensed library is for personal use and TikTok has a separate one for brands. What each allows, and where to get music you can use everywhere.", `
<p><b>Mostly no.</b> Popular songs in Instagram's library are licensed for personal, non-commercial use, and some business accounts do not see them at all. On TikTok, a video that promotes a brand should use the Commercial Music Library. A small shop counts as a business too.</p>
<p>You have two safe ways: the free business library inside each app, or music with its own license that you put on the video before you upload it.</p>
${go("business", "Hear cleared music on my video")}
<h2>What each app says</h2>
${table(["Where", "Popular songs", "What a business can use there"], [
[`<a href="https://help.instagram.com/402084904469945/">Instagram</a>`, "For personal, non-commercial use. Some business accounts have no access", "Meta Sound Collection: over 14,000 songs and sounds, also for ads"],
[`<a href="https://support.tiktok.com/en/business-and-creator/creator-and-business-accounts/commercial-use-of-music-on-tiktok">TikTok</a>`, "Not for content that promotes a brand, a product or a service", "Commercial Music Library, cleared in advance"]])}
<p>We read both help pages on December 30, 2026. This is what they say, not legal advice.</p>
<h2>Things people try</h2>
<ul><li><b>Switching to a creator or personal account.</b> You may see more songs again. The rule does not change: what matters is whether the post promotes something.</li>
<li><b>Using only a few seconds.</b> Neither page gives a number of seconds that is always fine.</li>
<li><b>Giving credit to the artist.</b> Credit is polite. It is not a license.</li>
<li><b>Copying what other shops do.</b> You see the posts that stayed up. You do not see the ones that were muted.</li></ul>
<h2>Free library or your own music?</h2>
${table(["Your video goes", "Use"], [
["Only to Instagram", "Meta Sound Collection. It is free and made for this"],
["Only to TikTok", "The Commercial Music Library. Also free"],
["To both, and to your website, LinkedIn or an ad elsewhere", "Music with a license of its own. A library inside one app is cleared for that app, so check before you post the same file in another"],
["Where a trending song is the whole idea", "Ask the rights holder, or pick another idea"]])}
<h2>One file for every place</h2>
<p>This is the case we made <a href="/sound-check?from=business">Sound Check</a> for. You open the finished video, hear 39 tracks on it, and save it with the one you like. The composers gave up their rights (CC0), so the same file can go on Instagram, TikTok, your website and into ads, without credit. None of these songs is trending, and you should know that before you pay.</p>
<p>Two more things to know. When you post on TikTok and say that the video promotes something, it asks you to confirm that you may use the music. Our <a href="/sound-check/music.txt">list of composers and sources</a> is your answer. And a robot can still flag free music by mistake, because strangers sometimes register it as their own. Send the same list then.</p>
<p>Want to compare? <a href="/guides/royalty-free-music-pay-once">Music you pay for once, with prices</a>.</p>`],
];

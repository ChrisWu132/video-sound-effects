// The first screen of letters.anvolworks.com: pick a PDF, see its pages and the price.
// The file is read by PDF.js in this browser and never leaves it. The only thing we send is one word for how far a visitor got (tell), never the name, the size, the pages or the text.
const PDFJS = "/letters/pdfjs/", MB = 50, $ = (id) => document.getElementById(id);
const pick = $("pick"), order = $("order"), input = $("file"), wrong = $("wrong"), pages = $("pages"), kinds = [...document.querySelectorAll("[name=mail]")], MAX = Math.max(...kinds.map((k) => +k.dataset.max));
const told = new Set(), tell = (word) => { if (told.has(word)) return; told.add(word); navigator.sendBeacon("/step" + (/[?&]us=1\b/.test(location.search) ? "?us=1" : ""), `${location.pathname} ${word}`); };
let turn = 0, open; // turn: a file picked later wins. open: the PDF on the screen

class Say extends Error {} // a sentence for the visitor
const AGAIN = "Open the original and save it as a PDF again, then pick the new copy.";

async function read(file) {
  if (file.size > MB * 1024 * 1024) throw new Say(`This file is ${Math.ceil(file.size / 1024 / 1024)} MB. We can read up to ${MB} MB. Save it as a smaller PDF, or scan it at a lower quality.`);
  let data; try { data = new Uint8Array(await file.arrayBuffer()); } catch { throw new Say("Your device did not let us read this file. If it is in a cloud folder, download it first, then pick it again."); }
  if (!data.length) throw new Say("This file is empty. If it is still downloading, wait until it is done and pick it again.");
  if (!new TextDecoder("latin1").decode(data.subarray(0, 1024)).includes("%PDF-")) throw new Say("This is not a PDF. In Word, Pages or Google Docs, save or download it as a PDF. For a photo, print it to PDF. Then pick that file.");
  let lib; try { lib = await import(PDFJS + "pdf.min.mjs"); } catch { throw new Say("The part of this page that reads PDFs did not load. Check your connection, or try a newer browser, and pick the file again."); }
  lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
  try { return await lib.getDocument({ data, cMapUrl: PDFJS + "cmaps/", cMapPacked: true, standardFontDataUrl: PDFJS + "standard_fonts/", wasmUrl: PDFJS + "wasm/", iccUrl: PDFJS + "iccs/" }).promise; } catch (e) {
    throw new Say(e?.name === "PasswordException" ? "This PDF is locked with a password. Save a copy without the password and pick that one." : `This PDF is damaged and cannot be opened. ${AGAIN}`);
  }
}

async function draw(pdf, n) {
  const page = await pdf.getPage(n), size = page.getViewport({ scale: 1 }), canvas = document.createElement("canvas"), viewport = page.getViewport({ scale: Math.min(720 / size.width, 1400 / size.height) });
  canvas.width = Math.max(1, Math.floor(viewport.width)); canvas.height = Math.max(1, Math.floor(viewport.height)); canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `Page ${n}`);
  await page.render({ canvas, viewport }).promise; page.cleanup();
  const figure = document.createElement("figure"), caption = document.createElement("figcaption"); caption.textContent = n; figure.append(canvas, caption); return figure;
}

function total() { const price = kinds.find((k) => k.checked).value; $("total").textContent = $("pay-price").textContent = `$${price}`; }

function close() { open?.loadingTask.destroy(); open = null; pages.replaceChildren(); order.hidden = true; pick.hidden = false; pick.classList.remove("busy"); }

async function take(file) {
  const mine = ++turn; tell("file"); close(); wrong.textContent = ""; pick.classList.add("busy");
  let pdf; try {
    pdf = await read(file); if (mine !== turn) return pdf.loadingTask.destroy();
    const n = pdf.numPages; if (n > MAX) throw new Say(`This PDF has ${n} pages. One letter can have up to ${MAX}. Pick a shorter file, or save only the pages you need as a new PDF.`);
    const first = await draw(pdf, 1).catch(() => { throw new Say(`This PDF opens, but its first page cannot be shown. ${AGAIN}`); }); if (mine !== turn) return pdf.loadingTask.destroy();
    open = pdf; pages.append(first); pages.classList.toggle("one", n === 1);
    $("count").textContent = n === 1 ? "1 page" : `${n} pages, on ${Math.ceil(n / 2)} ${n > 2 ? "sheets" : "sheet"}`;
    for (const k of kinds) k.disabled = n > +k.dataset.max; if (kinds.find((k) => k.checked).disabled) kinds.find((k) => !k.disabled).checked = true;
    total(); $("closed").hidden = true; $("pay").hidden = false; pick.hidden = true; pick.classList.remove("busy"); order.hidden = false; scrollTo(0, 0); $("count").focus({ preventScroll: true }); tell("price");
    for (let i = 2; i <= n; i++) { const next = await draw(pdf, i).catch(() => { throw new Say(`Page ${i} of this PDF cannot be shown, so we cannot say how it would print. ${AGAIN}`); }); if (mine !== turn) return; pages.append(next); }
  } catch (e) {
    if (open !== pdf) pdf?.loadingTask.destroy(); if (mine !== turn) return;
    close(); wrong.textContent = e instanceof Say ? e.message : "Something went wrong while reading this file. Pick it again, or try another browser."; scrollTo(0, 0);
  }
}

const picked = () => { const [file] = input.files; input.value = ""; if (file) take(file); };
input.addEventListener("change", picked); if (input.files.length) picked(); // on a slow line the file can be there before this script
for (const k of kinds) k.addEventListener("change", total);
$("again").addEventListener("click", () => input.click());
// A file may be dropped anywhere, so that a miss does not open it in place of this page.
const holds = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
for (const type of ["dragenter", "dragover"]) addEventListener(type, (e) => { if (holds(e)) { e.preventDefault(); pick.classList.add("over"); } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) pick.classList.remove("over"); });
addEventListener("drop", (e) => { if (!holds(e)) return; e.preventDefault(); pick.classList.remove("over"); const { files } = e.dataTransfer; if (files.length > 1) { turn++; close(); wrong.textContent = "One PDF at a time, please. To send several, join them into one PDF first."; } else if (files[0]) take(files[0]); });
$("pay").addEventListener("click", () => { tell("want"); $("pay").hidden = true; $("closed").hidden = false; $("closed-title").focus(); });
// The email box (/notify/box.js) puts a status line in the form once the address is saved.
new MutationObserver(() => { if (document.querySelector("#closed form [role=status]")) tell("left"); }).observe(document.querySelector("#closed form"), { childList: true });

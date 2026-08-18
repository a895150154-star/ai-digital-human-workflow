#!/usr/bin/env node

import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";

const projectRoot = process.cwd();
const timingPath = resolve(projectRoot, "remotion/glm-5-3-cybersecurity-v1/src/chapters/01-main/timing.ts");
const outputPath = resolve(projectRoot, "output/2026-08-14_glm-5-3-cybersecurity_v1/subtitles.srt");
const source = readFileSync(timingPath, "utf8");
const captionBlock = source.match(/export const captions = \[([\s\S]*?)\] as const;/)?.[1];
if (!captionBlock) throw new Error("Unable to locate captions in timing.ts");

const cues = [];
const cuePattern = /\{start:\s*([\d.]+),\s*end:\s*([\d.]+),\s*text:\s*'([^']*)'\}/g;
for (const match of captionBlock.matchAll(cuePattern)) {
  cues.push({start: Number(match[1]), end: Number(match[2]), text: match[3].replaceAll("\\n", "\n")});
}
if (!cues.length) throw new Error("No subtitle cues were parsed");

const timestamp = (seconds) => {
  const totalMs = Math.round(seconds * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

const srt = cues.map((cue, index) => [
  String(index + 1),
  `${timestamp(cue.start)} --> ${timestamp(cue.end)}`,
  cue.text,
  "",
].join("\n")).join("\n");

mkdirSync(dirname(outputPath), {recursive: true});
writeFileSync(outputPath, srt);
console.log(JSON.stringify({outputPath, cueCount: cues.length}, null, 2));

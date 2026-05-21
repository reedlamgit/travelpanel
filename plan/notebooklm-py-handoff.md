## Part 1: YouTube to transcript pre-processing flow

### Goal of this first half

Before anything goes into NotebookLM, the system needs a reliable way to turn a YouTube video or playlist into local text files.

The preferred first-half pipeline is:

1. accept a YouTube video URL or playlist URL
2. download audio with `yt-dlp`
3. normalize or convert audio to `mp3` with `ffmpeg`
4. send audio to Groq Whisper for speech-to-text
5. save a readable Markdown transcript locally

This output then becomes an input candidate for the second half of the flow, where NotebookLM can ingest source files and generate downstream artifacts.

### Why this approach

The local environment already has the key tools required for this path:

- `yt-dlp`
- `ffmpeg`
- `python3`
- `uv`

That makes this a practical and low-friction implementation path.

The intended design is a small Python CLI rather than a web app or API service, because:

- the repo is currently minimal
- the workflow is batch-oriented
- a CLI is the simplest component for another agent to implement and compose

### Bottom-line assessment

This first-half flow should be implemented as a standalone preprocessing component.

It does not need `openab` to work. `openab` is better understood as a bot or orchestration host for chat platforms, not as the core media-processing pipeline.

If later desired, the standalone CLI can be wrapped by another tool, agent, or `openab`-style orchestration layer. But for the implementation target in this thread, the cleanest shape is:

- local Python CLI
- local media download and conversion
- remote Groq transcription call
- local Markdown transcript output

### Recommended component shape

Implement a Python CLI command such as:

```bash
youtube-to-text "<youtube-url>" --out ./artifacts
```

Expected environment variable:

```bash
GROQ_API_KEY=...
```

Suggested CLI flags:

- `--out-dir` for output location
- `--model` with default `whisper-large-v3`
- `--language` optional override
- `--keep-audio` to retain final `mp3`
- `--overwrite` or `--skip-existing` for deterministic reruns

### Supported input scope

First version should support:

- single YouTube video URL
- YouTube playlist URL

It does not need to support channel-wide crawling or arbitrary websites in v1.

### Intended workflow

The first-half implementation flow should be:

1. validate that the input looks like a YouTube video or playlist URL
2. resolve one or more media items using `yt-dlp`
3. download best available audio for each item
4. convert or normalize the result into one stable `mp3` file per item with `ffmpeg`
5. send the audio to Groq speech-to-text
6. write one Markdown transcript per media item
7. return structured metadata and local file paths for the next stage

### Recommended module split

Another agent can implement this as a thin set of modules:

- `cli`: parse args and orchestrate the run
- `downloader`: wrap `yt-dlp`, resolve metadata, fetch audio
- `audio`: normalize to `mp3`, optionally split large files
- `transcriber`: call Groq transcription API and merge chunk results
- `writer`: render Markdown transcript and job metadata

### Transcript output format

Primary output should be Markdown.

Each transcript file should include:

- video title
- source URL
- uploader or channel if available
- duration if available
- transcription model used
- processing timestamp
- transcript body

Recommended transcript body style:

- timestamped segments when available
- clean readable text blocks

For playlists:

- generate one `.md` transcript per item
- generate one lightweight playlist index Markdown file listing all items and transcript paths

### Large-file behavior

The implementation should assume some audio files may be too large for a single transcription upload.

Therefore the design should include:

- local size check before upload
- audio chunking with `ffmpeg` when needed
- chunk-by-chunk transcription
- timestamp offset handling when merging chunks
- a single final merged Markdown transcript per source item

### Reliability expectations

This first-half component should add defensive logic around the shell tools and Groq API call.

Required safeguards:

- fail fast if `GROQ_API_KEY` is missing
- clear error if `yt-dlp` download fails
- clear error if `ffmpeg` conversion fails
- retry logic for transient Groq API failures
- timeouts for long-running transcription steps
- per-item isolation in playlists so one failed item does not destroy completed outputs

Recommended behavior:

- use deterministic output folders and filenames
- include the YouTube video id in filenames to avoid collisions
- preserve completed transcript files even if later items fail

### Recommended file layout

Use a stable layout such as:

```text
<outputDir>/
  playlist-index.md              # only for playlist runs
  <slug>-<videoId>/
    source.json
    audio.mp3
    transcript.md
```

Suggested `source.json` contents:

- source URL
- video id
- title
- uploader
- duration
- download timestamp
- transcription model
- resulting transcript path
- chunk metadata if chunking was required

### Comparison with `openab`

`openab` should not be treated as the implementation target for this first half.

Reason:

- `openab` is primarily a chat-platform-to-agent bridge
- its speech-to-text support is about transcribing user voice attachments into prompt text
- it is not a YouTube ingestion, download, conversion, and transcript-export pipeline

Useful idea to borrow from that ecosystem:

- keep the transcription client provider-agnostic where possible
- design the transcriber around an OpenAI-compatible `audio/transcriptions` style interface

That means the CLI can start with Groq, but should be structured so another provider or local Whisper-compatible backend can be swapped in later with minimal changes.

### Best first milestone

The safest first version is:

- Python CLI only
- single YouTube video plus playlist support
- `yt-dlp` download
- `ffmpeg` conversion to `mp3`
- Groq Whisper transcription
- Markdown transcript output

### Good second milestone

Add:

- provider abstraction for transcription backend
- optional JSON transcript output
- better transcript formatting from verbose segment data
- resumable playlist runs
- richer retry and recovery behavior

### Decision summary for another agent

If the question is "what should be built for the first half of this workflow?", the answer is:

Build a standalone Python preprocessing CLI that:

- takes a YouTube video or playlist URL
- downloads audio with `yt-dlp`
- converts or normalizes it with `ffmpeg`
- transcribes it using Groq Whisper
- saves local Markdown transcripts and metadata for the next stage

This component should be independent from NotebookLM and should hand clean local files to the second-half NotebookLM workflow.

---

# `notebooklm-py` Handoff Notes

## What this library is

[`teng-lin/notebooklm-py`](https://github.com/teng-lin/notebooklm-py) is an unofficial Python library and CLI for automating Google NotebookLM.

It is designed to operate against a real Google account and a real NotebookLM workspace. It is not a local-only simulator.

## Bottom-line assessment

For the target flow below, the library appears to support the required operations:

1. Create a new NotebookLM notebook
2. Upload files or other sources into that notebook
3. Ask NotebookLM to generate artifacts such as reports, quizzes, or slide decks
4. Download the generated outputs locally

This makes it a plausible implementation choice for an internal tool, workflow automation, or agent component.

The main risk is reliability: this is not an official Google SDK. The project states that it uses undocumented NotebookLM APIs, so Google can change behavior without notice.

## Account and data model

### Authentication

The library logs into a real Google account used for NotebookLM.

Documented auth patterns include:

- `notebooklm login` opening a browser for Google sign-in
- importing cookies from an already logged-in browser
- persisting session state in `storage_state.json`

This means the automation acts on the authenticated NotebookLM account, not on a local sandbox.

### Where uploaded material goes

When files, URLs, pasted text, or other sources are added through this library, they are uploaded into NotebookLM notebooks associated with the authenticated Google account.

Implication:

- source material will live in NotebookLM
- generated artifacts are NotebookLM outputs tied to that account/session
- access, retention, and sharing behavior should be treated as NotebookLM platform behavior

## Capability summary

### Notebook management

The repo documents notebook creation and notebook selection/use.

Expected capability:

- create notebook
- list notebooks
- select active notebook
- work against a specific notebook id

### Source ingestion

The repo documents adding sources to NotebookLM, including file upload and other source types.

Expected source types include:

- local files
- URLs
- Google Drive / Docs style sources
- pasted text

This is enough for a component that ingests one or more user-provided source documents into a fresh notebook.

### Artifact generation

The repo advertises generation support for several NotebookLM artifact types, including:

- reports
- quizzes
- flashcards
- mind maps
- audio overviews
- slide decks

For the requested workflow, the important ones are:

- `generate_report(...)`
- `generate_quiz(...)`
- slide deck generation support

### Artifact download/export

The repo specifically highlights exporting outputs in formats not always exposed directly in the web UI.

Important export paths:

- report: Markdown
- quiz / flashcards: `JSON`, Markdown, HTML
- slide deck: `PDF` and `PPTX`

The `PPTX` export is especially notable because the project explicitly positions it as a capability beyond the standard NotebookLM web UI flow.

## Fit for the desired flow

### Supported target flow

The intended implementation flow can be modeled like this:

1. Authenticate to NotebookLM with a Google account
2. Create a new notebook
3. Upload one or more files or sources
4. Wait until sources are accepted and usable
5. Generate one or more artifacts:
   - report
   - quiz
   - slide deck
6. Download those artifacts to local storage
7. Return metadata and local file paths to the caller

### Practical conclusion

Based on the repository documentation, this library is a good functional match for:

- one-shot workflow automation
- internal backend service wrapping NotebookLM
- an agent tool/component used by another orchestration layer

It is a weaker fit for:

- mission-critical production systems that need stability guarantees
- compliance-sensitive flows that cannot tolerate a third-party unofficial integration
- systems that require a formal Google-supported API contract

## Risks and constraints

### 1. Unofficial API risk

This is the biggest risk.

Because the library uses undocumented NotebookLM APIs:

- endpoints may change
- request/response shapes may change
- auth handling may break
- export behaviors may regress
- the library may lag behind NotebookLM product changes

### 2. Authentication fragility

The library relies on browser-based login or imported browser cookies. That can be workable, but it is more fragile than a standard OAuth server-to-server integration.

Operational concerns:

- session expiry
- cookie invalidation
- account switching confusion
- headless or remote deployment complexity

### 3. Account-scoped side effects

Actions happen inside a real NotebookLM account.

That means:

- uploaded material is really uploaded
- notebooks are really created
- generated artifacts are really created under that account

The caller should assume account state changes persist.

### 4. Throughput and waiting behavior

NotebookLM artifact generation is asynchronous from a workflow perspective, even if abstracted by the library.

A robust implementation should expect:

- waiting after upload before generation succeeds
- waiting after generation before download is ready
- retries and timeout handling

### 5. Policy / privacy review

Before adopting this in a business workflow, the team should review:

- whether sending the source material to NotebookLM is acceptable
- whether using an unofficial integration is acceptable
- who owns the NotebookLM account used for automation

## Recommended component design

Another agent can implement this as a thin wrapper component around `notebooklm-py`.

### Suggested interface

The component should expose a single high-level workflow API such as:

```ts
type NotebookLmJobInput = {
  notebookTitle: string
  sources: Array<
    | { type: "file"; path: string }
    | { type: "url"; url: string }
    | { type: "text"; text: string; title?: string }
  >
  outputs: Array<"report" | "quiz" | "slides">
  outputDir: string
  prompts?: {
    reportPrompt?: string
    quizPrompt?: string
    slidesPrompt?: string
  }
}

type NotebookLmJobResult = {
  notebookId: string
  notebookTitle: string
  generated: Array<
    | { kind: "report"; format: "md"; path: string }
    | { kind: "quiz"; format: "json" | "md" | "html"; path: string }
    | { kind: "slides"; format: "pdf" | "pptx"; path: string }
  >
}
```

### Suggested execution steps

1. Validate inputs and ensure `outputDir` exists
2. Ensure the NotebookLM session is authenticated
3. Create a new notebook
4. Upload all sources
5. Poll or wait until the notebook is ready for generation
6. Generate each requested output artifact
7. Download each artifact into `outputDir`
8. Return a structured result with notebook id and output file locations

## Recommended reliability controls

Any implementation should add defensive logic around the library.

### Required safeguards

- explicit auth check before starting work
- retry logic for transient generation/download failures
- timeouts for upload and generation
- structured logging with notebook id and source counts
- clear error surfaces for:
  - login/session failure
  - source upload failure
  - generation timeout
  - download failure

### Recommended operational behavior

- create one notebook per job for isolation
- keep outputs deterministic in naming
- record notebook id so failures can be inspected manually in NotebookLM
- preserve downloaded outputs even if later steps fail

## Recommended file naming

Use a stable layout such as:

```text
<outputDir>/
  notebooklm-job.json
  report.md
  quiz.json
  quiz.md
  slides.pdf
  slides.pptx
```

Suggested `notebooklm-job.json` contents:

- timestamp
- notebook id
- notebook title
- uploaded source list
- requested outputs
- downloaded file paths
- error details if partial failure occurs

## Suggested implementation strategy

### Best initial use case

The safest first version is:

- single account
- single notebook per run
- file upload only
- generate report, quiz, and slides
- download report as Markdown, quiz as JSON, slides as both PDF and PPTX

This keeps the wrapper simple while proving the core flow.

### Good first milestone

Implement a command or service entrypoint like:

```bash
run-notebooklm-job \
  --title "My Notebook" \
  --file ./source1.pdf \
  --file ./source2.docx \
  --output report \
  --output quiz \
  --output slides \
  --out ./artifacts
```

### Good second milestone

Add:

- source URLs and text snippets
- custom prompts/instructions for report/quiz/slides
- partial retry on failed generation/download steps

## Decision summary for another agent

If the question is "can `notebooklm-py` be used to implement this component?", the answer is:

Yes, it appears to support the full workflow:

- create notebook
- upload material
- generate report
- generate quiz
- generate slides
- download generated artifacts, including `PPTX` for slides

But the implementing agent should treat it as an unofficial, account-bound, potentially brittle dependency and build retry/error-handling around it.

## Suggested go / no-go guidance

### Go if

- this is an internal automation or prototype
- a real Google/NotebookLM account can be dedicated to the workflow
- occasional breakage can be tolerated and repaired

### No-go if

- the workflow needs contractual API stability
- the workflow cannot upload source content to NotebookLM
- the system requires formal vendor support

## Sources

- Main repo: <https://github.com/teng-lin/notebooklm-py>
- README / repo overview: <https://github.com/teng-lin/notebooklm-py>
- Python API docs: <https://github.com/teng-lin/notebooklm-py/blob/main/docs/python-api.md>
- CLI reference: <https://github.com/teng-lin/notebooklm-py/blob/main/docs/cli-reference.md>
- Configuration: <https://github.com/teng-lin/notebooklm-py/blob/main/docs/configuration.md>
- Troubleshooting: <https://github.com/teng-lin/notebooklm-py/blob/main/docs/troubleshooting.md>
- Skill examples: <https://github.com/teng-lin/notebooklm-py/blob/main/SKILL.md>

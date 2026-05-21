# Source Notes

These notes document the design inputs used for the Skill Architect meta skill.

## Claude Code Guidance

Project-level guidance from Claude Code emphasizes:
- keeping project instructions in `./CLAUDE.md`
- making instructions specific and well-structured
- including architecture, commands, and workflow conventions
- using imports to keep top-level memory compact

Those ideas map well to skill design:
- concise top-level instructions
- references for deeper material
- clear project or workflow boundaries

## ADK and Antigravity Interpretation

Official Google ADK documentation supports:
- modular agents
- workflow agents such as sequential and parallel orchestration
- tool-based specialization
- callback-based controls and validation opportunities

The original X article requested by the user was not directly readable without login during this session.
The five pattern interpretations in this skill were therefore grounded in:
- the pattern names supplied by the user
- accessible public summaries of the post
- official ADK documentation on modular agents, tools, workflows, and callbacks

## Important Inference

The pattern definitions used here are an informed synthesis, not a verbatim reproduction of the X article.

In particular:
- Tool Wrapper, Generator, and Reviewer map cleanly to prompt-and-resource design
- Inversion and Pipeline need stronger validation mechanisms than prompt text alone if reliability matters

When an official, fully accessible canonical write-up becomes available, prefer that as the reference source.

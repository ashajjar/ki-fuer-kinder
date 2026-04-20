# CLAUDE.md

This file provides guidance to an AI Agent when working with code in this repository.

## Project Overview

AI for kids is an app that is a simple chat app that answers kids' questions in simple kids suitable way. The main idea is that it is safe for kids. And it should refuse to answer any thing that can cause harm in any way. It should be SUPER CONSERVATIVE.


## Architecture

For now it is not clear but most likely it is gonna be a frontend and an LLM


# Code Standards

- Follow SOLID, DRY, KISS, and YAGNI principles strictly.
- Before writing new code, search the codebase for existing utilities, helpers, or abstractions that already solve the problem. Reuse over rewrite.
- Keep responses short. No explanations unless asked. No restating the task.
- Prefer small, focused functions with single responsibilities.
- Extract shared logic into reusable modules rather than duplicating.
- Do not add abstractions preemptively — only when there's a concrete second use case.
- When modifying existing code, refactor toward these principles rather than bolting on.
- Use consistent naming conventions and formatting throughout the codebase.
- Ensure error handling is comprehensive and informative.

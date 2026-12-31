# Project Runner

A repository-aware launcher for the central GitHub workspace.

## Why this exists
The Floot preview iframe was only a static HTML viewer. It could not install dependencies, run package scripts, or host a real development server. Project Runner routes each project folder to a full browser development workspace that reads the folder's complete GitHub tree.

## Runtime
The launcher uses StackBlitz's GitHub importer / WebContainers. A project folder is opened by its exact GitHub path, so its `package.json`, source files, assets, and supported dependencies are imported together. Projects with a `package.json` can be imported, but only technologies supported by WebContainers will execute. Native binaries, unsupported runtimes, external databases, and production VPS services still need a separate hosted runtime.

## Run locally
Open `index.html` in a browser. It reads the public GitHub repository tree and builds project launch cards. No GitHub token is required for this public repository.

## Add a project
Create a new root folder in the repository. Put the complete project inside it. For Node-based projects, add a `package.json` with a clear `start` script. Add a `.stackblitzrc` when a non-default start command is needed.

## Source of truth
GitHub remains the source of truth. The runner does not copy or rewrite project files.

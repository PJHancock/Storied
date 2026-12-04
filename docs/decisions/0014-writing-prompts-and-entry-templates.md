# Writing prompts and entry templates

## Plan

Keep authoring aids distinct from AI instructions and from canonical journal entries. Store user-created templates in the native SQLite vault, expose validated CRUD through the typed bridge, manage them in Settings, and offer them from the Add composer. Provide a few read-only starter examples so the feature is useful before users create their own.

## Implementation

Templates have a `prompt` or `entry` kind, title, content, revision and update time. Native validation enforces UUIDs, kinds, non-empty trimmed values, payload length limits, a 60-template cap, and optimistic revisions for edits/deletion. SQLite snapshots already used for backup include the template table.

A prompt is displayed separately above the draft editor and never inserted automatically or sent as AI guidance. An entry template appends to the current unsaved draft; it never edits an existing entry. Both built-in and custom options are available in the Add composer. User-created options can be created, edited and deleted in Settings.

## Evaluation limits

The entry starter is only applied to the draft held by the existing draft-saving path. Review custom template content before using it; content remains user-authored text and is not interpreted as instructions by this feature. Native storage remains authoritative. A synthetic-vault UI review is still required before calling this slice complete.

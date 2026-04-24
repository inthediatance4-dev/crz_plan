# Sketch Mentor Mood Drawing Design

## Goal

Refine the integrated `Sketch Mentor` experience so it feels lighter and more focused, while adding a direct in-page drawing path for the “今日创作题” flow.

This change covers three related UX fixes:

1. Remove extra showcase-navigation buttons from `Sketch Mentor`.
2. Remove the `Sketch Mentor` prefix from the three linked project page titles.
3. Add a simple in-page drawing board inside the mood prompt flow so a user can draw first and immediately send the drawing for AI interpretation without uploading a separate file.

## Scope

### Included

- Remove the two `Vibe 展示页` buttons shown in the provided screenshots.
- Remove the homepage “做人格测试” secondary button from the `Sketch Mentor` landing hero.
- Change browser tab titles for:
  - `mech-sim/index.html`
  - `double-pendulum/index.html`
  - `flexible-arm/index.html`
- Add a lightweight drawing board to `sketch-mentor-src/src/tabs/MoodTab.jsx`.
- Allow the mood interpretation step to use either:
  - a drawn canvas image, or
  - an uploaded image.
- Keep existing Bailian proxy usage unchanged.

### Excluded

- No layers, shapes, text tool, or advanced illustration editor.
- No persistence across refreshes.
- No backend/API changes.
- No redesign of the rest of the `Sketch Mentor` information architecture.

## UX Design

### Navigation cleanup

`Sketch Mentor` should stop advertising the external Vibe showcase from inside the app shell. The app is now a focused tool, not a hub page.

The following will be removed:

- Home tab hero button: `打开 Vibe 展示页`
- Home tab footer button: `Vibe 展示页 →`
- Home tab hero secondary button: `做人格测试`

The remaining primary action on the home screen should continue to push users into the core drawing critique flow.

### Tab title cleanup

The three linked subpages should use plain English titles without the `Sketch Mentor |` prefix:

- `Mechanism Lab`
- `Double Pendulum`
- `Robot Control`

This keeps browser tabs cleaner and avoids making unrelated pages look like nested Sketch Mentor views.

### Mood drawing flow

The “今日创作题” tab keeps its four-step rhythm, but Step 3 becomes more useful:

1. Choose mood.
2. Generate prompt.
3. Create or upload artwork.
4. Interpret the result.

Step 3 should include a compact drawing board above or alongside the upload area.

The drawing board should provide:

- White canvas
- Brush color picker
- Brush size slider
- Pencil mode
- Eraser mode
- Undo
- Clear canvas
- “Use drawing for interpretation” action

The upload area remains available as a fallback path for users who already drew elsewhere.

## Component Design

### New component

Add a dedicated reusable component, tentatively `DrawingPad.jsx`, under `sketch-mentor-src/src/components/`.

Responsibilities:

- Own the canvas DOM interaction
- Track stroke history in memory
- Export the current canvas to a PNG data URL / blob-like payload
- Expose simple callbacks to the parent tab

The component should not know anything about Bailian prompts or interpretation logic.

### MoodTab responsibilities

`MoodTab.jsx` will:

- keep prompt generation logic as-is
- hold whichever image source is currently active
- accept either uploaded artwork or drawing-pad output
- show a preview for the active interpretation asset
- call the same AI interpretation pipeline for both paths

The interpretation request should remain a single-image request so the behavior stays predictable.

## Data Flow

### Prompt generation

Unchanged:

- user selects mood
- user clicks generate
- app stores `promptText`

### Drawing interpretation path

- user draws in `DrawingPad`
- user clicks “use drawing”
- `DrawingPad` exports a PNG
- `MoodTab` converts it into the same asset shape currently produced by `prepareImageAsset`
- `MoodTab` stores it as the current interpretation asset
- user clicks interpretation action
- app sends image + prompt text to `/api/bailian/chat`

### Upload interpretation path

Unchanged except that it shares the same state slot as the drawing path. The latest chosen source wins.

## Error Handling

- If the canvas is blank, “use drawing” should not produce a broken asset.
- If export fails, show a local error message in the same feedback area already used by the tab.
- If the user has neither uploaded nor exported a drawing, interpretation stays disabled.
- Existing AI request error handling remains unchanged.

## Testing

Add test coverage for:

- home tab no longer containing Vibe showcase buttons
- project titles no longer containing the `Sketch Mentor |` prefix
- `MoodTab` source containing drawing-pad integration markers
- styles containing drawing-pad classes

Behavioral verification after implementation:

- generate prompt
- draw on canvas
- export drawing into preview
- run interpretation
- upload still works afterward

## Risks

- Canvas interactions can feel broken on high-DPI screens if logical size and rendered size are mismatched.
- Undo support can get expensive if implemented with full image snapshots per pointer move; it should save per-stroke, not per-frame.
- Mixing upload and draw flows can confuse state if both previews are shown at once, so the UI should present one active asset clearly.

## Recommendation

Implement the smallest reliable drawing board first. A clean, limited in-page sketch surface is enough to unlock the “draw and interpret” workflow without turning the tab into a full painting app.

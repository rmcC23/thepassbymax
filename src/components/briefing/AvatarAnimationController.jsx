/**
 * AvatarAnimationController
 * Maps briefing phase → MaxAvatar state string.
 *
 * phase:  "loading" | "revealing" | "speaking" | "done"
 * state:  "idle"    | "greeting"  | "speaking" | "success"
 */
import MaxAvatar from "./MaxAvatar";

export default function AvatarAnimationController({ accent, glow, phase, size = 110 }) {
  const stateMap = {
    loading:   "thinking",
    revealing: "greeting",
    speaking:  "speaking",
    done:      "success",
  };
  const state = stateMap[phase] || "idle";

  return <MaxAvatar accent={accent} glow={glow} state={state} size={size} />;
}
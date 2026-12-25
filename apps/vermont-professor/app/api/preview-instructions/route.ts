import { check, endpoint } from "../../../lib/server";
import { AppError, field, maxStyleNotes } from "../../../lib/wardrobe";

export function PUT(request: Request) {
  return endpoint(request, async ({ db }) => {
    const { previous, instructions } = await request.json();
    const saved = await db.rpc("vp_save_preview_instructions", {
      p_previous: field(previous, "previous image instructions", maxStyleNotes),
      p_value: field(instructions, "image instructions", maxStyleNotes),
    });
    check(saved.error);
    if (!saved.data)
      throw new AppError(
        409,
        "Your image instructions changed on another device. Reopen the editor to review them.",
      );
    return { saved: true };
  });
}

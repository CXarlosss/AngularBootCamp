import { createSafeActionClient } from "next-safe-action";

export const actionClient = createSafeActionClient({
  handleServerError(e: any) {
    console.error("Action Error:", e);
    return "Ha ocurrido un error interno en el servidor.";
  },
});

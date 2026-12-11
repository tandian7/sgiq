// Point d’entrée de la fonction Supabase idees-ia. Toute la logique est dans handler.ts.
import { handle } from "./handler.ts";

Deno.serve(handle);

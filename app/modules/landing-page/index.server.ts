import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing-page";

export type {
  LandingCourse,
  LandingPage,
  LandingStats,
} from "./lib/landing-page";

/**
 * The landing page's content bound to a database. The app uses
 * `landingPage`; tests build their own against a test database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * Everything the landing page shows about the catalogue, drawn only
     * from published courses: the newest course as the spotlight, the next
     * three as featured courses, and the catalogue totals.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const landingPage = /* @__PURE__ */ createLandingPage(db);

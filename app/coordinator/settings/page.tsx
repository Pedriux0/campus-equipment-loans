// Coordinator settings: switch the read-only equipment API on or off.
// Rendering: DYNAMIC (force-dynamic). It must show the setting as it is right
// now, and from Milestone 9 it reads the logged-in user's session.
import type { Metadata } from "next";
import Link from "next/link";
import { setApiAccess } from "@/app/actions/settings";
import { getSettings } from "@/lib/settings";
import { requireStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings | Campus AV & Equipment Loans" };

export default async function SettingsPage() {
  await requireStaff("coordinator"); // Milestone 9: redirects to login if not a Coordinator
  const { apiEnabled } = getSettings();

  return (
    <main id="content" className="page">
      <p className="breadcrumb">
        <Link href="/coordinator">← Requests to review</Link>
      </p>
      <h1 className="page__title">Settings</h1>

      <section className="setting" aria-labelledby="api-title">
        <h2 id="api-title" className="setting__title">
          Public equipment API
        </h2>
        <p>
          Read-only JSON of the equipment list, for a kiosk or other campus systems. It never includes requests or
          personal information.
        </p>
        <ul className="setting__routes">
          <li>
            <code>GET /api/equipment</code> — every item
          </li>
          <li>
            <code>GET /api/equipment/search?q=mic&amp;category=Audio</code> — filtered
          </li>
        </ul>

        <p className={`setting__state setting__state--${apiEnabled ? "on" : "off"}`} role="status">
          {apiEnabled ? "On: both routes are answering." : "Off: both routes answer 503 Service Unavailable."}
        </p>

        {/* A plain form posting to a server action: works even with JavaScript off. */}
        <form action={setApiAccess}>
          <input type="hidden" name="apiEnabled" value={apiEnabled ? "0" : "1"} />
          <button type="submit" className={`button${apiEnabled ? " button--stop" : ""}`}>
            {apiEnabled ? "Turn the API off" : "Turn the API on"}
          </button>
        </form>
      </section>
    </main>
  );
}

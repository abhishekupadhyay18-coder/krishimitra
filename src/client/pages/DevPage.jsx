import { useEffect, useState } from 'react';
import { getHealth, getDemoData } from '../services/devApi.js';

// Development-only diagnostics page (English only on purpose). Route: /dev.
function Section({ title, rows, columns }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">
        {title} <span className="text-sm font-normal text-ink-soft">({rows.length})</span>
      </h2>
      {rows.length === 0 ? (
        <p className="mt-1 text-ink-soft">No data available yet.</p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-alt">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="px-3 py-2 font-semibold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  {columns.map((c) => (
                    <td key={c} className="px-3 py-2">{String(r[c] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function DevPage() {
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await getHealth();
        const demo = await getDemoData();
        if (active) setState({ status: 'connected', data: demo.data });
      } catch {
        if (active) setState({ status: 'error', data: null });
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto min-h-dvh max-w-4xl bg-page p-4 text-ink sm:p-8">
      <h1 className="text-2xl font-bold">KrishiMitra — Development Page</h1>
      <p className="text-ink-soft">React → Express → Prisma → PostgreSQL</p>

      {state.status === 'loading' && <p className="mt-4">Checking database…</p>}
      {state.status === 'error' && (
        <p role="alert" className="mt-4 rounded-lg border border-danger-line bg-danger-soft p-3 text-danger-ink">
          Unable to load your data right now.
        </p>
      )}
      {state.status === 'connected' && (
        <>
          <p role="status" className="mt-4 rounded-lg border border-ok-line bg-ok-soft p-3 font-semibold text-ok-ink">
            Database Connected
          </p>
          <p className="mt-2 inline-block rounded bg-warn-soft px-2 py-1 text-sm font-semibold text-warn-ink">
            Demo Data (seeded for development)
          </p>
          <Section title="Users" rows={state.data.users} columns={['name', 'email', 'role', 'state', 'approvalStatus']} />
          <Section title="Farmer Profiles" rows={state.data.profiles} columns={['farmName', 'village', 'currentCrop']} />
          <Section title="Expenses" rows={state.data.expenses} columns={['type', 'category', 'amount', 'description']} />
          <Section title="Work History" rows={state.data.workHistory} columns={['workType', 'description']} />
          <Section title="Family Members" rows={state.data.familyMembers} columns={['name', 'relationship', 'permissions']} />
          <Section title="Approval Records" rows={state.data.approvals} columns={['status', 'submittedAt', 'reviewedAt']} />
        </>
      )}
    </main>
  );
}

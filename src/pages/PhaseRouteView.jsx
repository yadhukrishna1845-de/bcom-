import React from "react";
import { Link, useParams } from "react-router-dom";
import departments from "../data/departments.json";
import roles from "../data/roles.json";
import labs from "../data/labs.json";
import companies from "../data/companies.json";
import { getDeptTheme } from "../utils/theme";

export default function PhaseRouteView({ kind }) {
  const params = useParams();

  if (kind === "department") {
    const dept = departments.find((d) => d.id === params.id) || departments[0];
    const theme = getDeptTheme(dept.accent);
    const deptRoles = roles.filter((r) => r.deptId === dept.id);
    const deptLabs = labs.filter((l) => l.deptId === dept.id);
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className={`corp-card border-t-4 ${theme.borderTop} p-6`}>
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold ${theme.badge}`}>
            {dept.roleCount} Roles &bull; {dept.labCount} Labs
          </span>
          <h1 className="type-page mt-3 text-[#10122F] dark:text-white">{dept.name}</h1>
          <p className="mt-2 max-w-3xl text-[15px] text-[#626879] dark:text-[#D4D7E5]">{dept.description}</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="corp-card p-6">
            <h2 className="type-card text-[#10122F] dark:text-white">Job Roles ({deptRoles.length})</h2>
            <div className="mt-3 grid gap-2.5">
              {deptRoles.map((r) => (
                <Link
                  key={r.id}
                  to={`/roles/${r.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#080B35]/12 px-4 py-3 text-[14px] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:hover:bg-[#171D58]"
                >
                  <div>
                    <span className="font-semibold text-[#10122F] dark:text-white">{r.title}</span>
                    <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">{r.summary}</p>
                  </div>
                  <span className={`text-[12px] font-semibold ${theme.text}`}>Open &rarr;</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="corp-card p-6">
            <h2 className="type-card text-[#10122F] dark:text-white">Practice Labs ({deptLabs.length})</h2>
            <div className="mt-3 grid gap-2.5">
              {deptLabs.map((l) => (
                <Link
                  key={l.id}
                  to={`/labs/${l.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#080B35]/12 px-4 py-3 text-[14px] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:hover:bg-[#171D58]"
                >
                  <div>
                    <span className="font-semibold text-[#10122F] dark:text-white">{l.title}</span>
                    <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">{l.summary}</p>
                  </div>
                  <span className={`text-[12px] font-semibold ${theme.text}`}>Open &rarr;</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "role") {
    const role = roles.find((r) => r.id === params.id);
    if (!role) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-12">
          <h1 className="type-section text-[#10122F] dark:text-white">Role not found</h1>
          <Link to="/departments" className="mt-4 inline-block text-[14px] font-semibold text-[#7957F5]">
            &larr; Back to Departments
          </Link>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link to={`/departments/${role.deptId}`} className="text-[12px] font-semibold text-[#626879] hover:text-[#7957F5]">
          &larr; Back to {role.deptId}
        </Link>
        <h1 className="type-page mt-2 text-[#10122F] dark:text-white">{role.title}</h1>
        <p className="mt-2 text-[15px] text-[#626879] dark:text-[#D4D7E5]">{role.summary}</p>
      </div>
    );
  }

  if (kind === "companies" || kind === "company") {
    const comp = kind === "company" ? companies.find((c) => c.id === params.id) : null;
    if (kind === "company" && comp) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <Link to="/companies" className="text-[12px] font-semibold text-[#626879] hover:text-[#7957F5]">
            &larr; Back to Company Library
          </Link>
          <h1 className="type-page mt-2 text-[#10122F] dark:text-white">{comp.name}</h1>
          <p className="mt-1 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            Sector: {comp.sector} &bull; Lab Focus: {comp.useInLabs}
          </p>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="type-page text-[#10122F] dark:text-white">Company Library ({companies.length})</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((c) => (
            <Link key={c.id} to={`/companies/${c.id}`} className="corp-card corp-card-hover p-4">
              <strong className="text-[#10122F] dark:text-white">{c.name}</strong>
              <p className="mt-1 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{c.sector}</p>
              <p className="mt-1 text-[12px] font-medium text-[#7957F5]">{c.useInLabs}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="type-page text-[#10122F] dark:text-white">COMMERCIA</h1>
      <Link to="/" className="mt-4 inline-block text-[14px] font-semibold text-[#7957F5]">
        &larr; Return Home
      </Link>
    </div>
  );
}

import departments from "../data/departments.json";
import roles from "../data/roles.json";
import certifications from "../data/certifications.json";
import labs from "../data/labs.json";

export function getAllDepartments() {
  return departments;
}

export function getDepartmentById(id) {
  return departments.find((d) => d.id === id) || null;
}

export function getAllRoles() {
  return roles;
}

export function getRoleById(id) {
  return roles.find((r) => r.id === id) || null;
}

export function getRolesForDepartment(deptId) {
  return roles.filter((r) => r.deptId === deptId);
}

export function getCertsForDepartment(deptId) {
  return certifications.filter((c) => c.departmentIds.includes(deptId));
}

export function getCertsForRole(role) {
  if (!role) return [];
  return certifications.filter(
    (c) => (role.certificationIds || []).includes(c.id) || c.roleIds.includes(role.id)
  );
}

export function getAllCertifications() {
  return certifications;
}

export function getLabsForDepartment(deptId) {
  return labs.filter((l) => l.deptId === deptId);
}

export function getRelatedRoles(role) {
  if (!role) return [];
  return (role.relatedRoleIds || [])
    .map((rid) => getRoleById(rid))
    .filter(Boolean);
}

export function getSourceMeta(sourceLabel) {
  switch (sourceLabel) {
    case "official-source":
      return {
        text: "Official Source Referenced",
        badgeClass: "bg-[#7BF2C0]/35 text-[#080B35] border border-[#7BF2C0] dark:bg-[#171D58] dark:text-[#7BF2C0] dark:border-[#7BF2C0]/45"
      };
    case "industry-reference":
      return {
        text: "Industry Reference",
        badgeClass: "bg-[#15D4D9]/20 text-[#080B35] border border-[#15D4D9]/60 dark:bg-[#171D58] dark:text-[#15D4D9] dark:border-[#15D4D9]/45"
      };
    default:
      return {
        text: "Sample Data (Indicative)",
        badgeClass: "bg-[#F4EC00]/35 text-[#080B35] border border-[#F4EC00] dark:bg-[#171D58] dark:text-[#F4EC00] dark:border-[#F4EC00]/45"
      };
  }
}

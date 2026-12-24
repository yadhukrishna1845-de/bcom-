/**
 * Transparent, deterministic Weighted Career Matching Algorithm.
 *
 * Formula:
 *   1. For every answered question q (weight W_q) and chosen option o:
 *      - Each department receives:  deptRaw[d] += (o.deptScores[d] || 0) * W_q
 *      - Each role receives:        roleBoostRaw[r] += (o.roleBoosts[r] || 0) * W_q
 *      - Selected skills & interest categories are tallied with W_q.
 *   2. For each department d, we divide deptRaw[d] by theoreticalMaxDept[d]
 *      (the sum across all 15 questions of max_option(deptScores[d]) * W_q)
 *      to normalize cleanly into 0–100%.
 *   3. For each role r belonging to department d:
 *      combinedRaw[r] = deptRaw[d] * 0.55 + roleBoostRaw[r] * 1.15
 *      divided by its theoreticalMaxRole[r], normalized into 0–100%.
 *   4. Missing answers are flagged via validation before computing final results.
 *   5. Ties break deterministically by alphabetical ID.
 */

export function validateQuizAnswers(questions, answers) {
  const missingIds = [];
  for (const q of questions) {
    if (!answers || !answers[q.id]) {
      missingIds.push(q.id);
    }
  }
  return {
    valid: missingIds.length === 0,
    missingIds
  };
}

export function computeCareerMatches(questions, answers, departments, roles, certifications) {
  const validation = validateQuizAnswers(questions, answers);
  if (!validation.valid) {
    throw new Error(`Missing answers for questions: ${validation.missingIds.join(", ")}`);
  }

  const deptRaw = Object.fromEntries(departments.map((d) => [d.id, 0]));
  const deptMax = Object.fromEntries(departments.map((d) => [d.id, 0]));
  const roleBoostRaw = Object.fromEntries(roles.map((r) => [r.id, 0]));
  const roleBoostMax = Object.fromEntries(roles.map((r) => [r.id, 0]));

  const categoryTotals = {};
  const matchedSkillWeights = {};
  const chosenCategories = [];

  for (const q of questions) {
    const w = Number(q.weight) || 1;
    // Compute theoretical maxima per question for deterministic 0-100 normalization
    for (const d of departments) {
      const maxOptDept = Math.max(0, ...q.options.map((o) => Number(o.deptScores?.[d.id] || 0)));
      deptMax[d.id] += maxOptDept * w;
    }
    for (const r of roles) {
      const maxOptRole = Math.max(0, ...q.options.map((o) => Number(o.roleBoosts?.[r.id] || 0)));
      roleBoostMax[r.id] += maxOptRole * w;
    }

    const chosenOptId = answers[q.id];
    const opt = q.options.find((o) => o.id === chosenOptId);
    if (!opt) continue;

    // Tally department weighted points
    let topOptWeight = 0;
    for (const [did, score] of Object.entries(opt.deptScores || {})) {
      if (deptRaw[did] !== undefined) {
        deptRaw[did] += Number(score) * w;
      }
      topOptWeight = Math.max(topOptWeight, Number(score));
    }

    // Tally role weighted points
    for (const [rid, boost] of Object.entries(opt.roleBoosts || {})) {
      if (roleBoostRaw[rid] !== undefined) {
        roleBoostRaw[rid] += Number(boost) * w;
      }
    }

    // Track interest category strength & matched skills
    const catScore = topOptWeight * w;
    categoryTotals[q.category] = (categoryTotals[q.category] || 0) + catScore;
    if (topOptWeight >= 3) {
      chosenCategories.push({ category: q.category, label: opt.label, deptScores: opt.deptScores || {} });
    }
    for (const sk of opt.skills || []) {
      matchedSkillWeights[sk] = (matchedSkillWeights[sk] || 0) + w;
    }
  }

  const rankedDepartments = departments
    .map((dept) => {
      const maxPossible = deptMax[dept.id] || 1;
      const pct = Math.min(100, Math.max(0, Math.round((deptRaw[dept.id] / maxPossible) * 100)));
      const matchingInterests = chosenCategories
        .filter((c) => (c.deptScores[dept.id] || 0) >= 3)
        .map((c) => c.category)
        .slice(0, 4);
      const matchingSkills = dept.technicalSkills.slice(0, 3);
      const skillsToImprove = dept.technicalSkills.slice(3, 5);
      const deptCerts = certifications
        .filter((c) => c.departmentIds.includes(dept.id))
        .slice(0, 3);
      const deptRoles = roles.filter((r) => r.deptId === dept.id).slice(0, 3);

      return {
        kind: "department",
        id: dept.id,
        title: dept.name,
        accent: dept.accent,
        matchPct: pct,
        rawScore: Number(deptRaw[dept.id].toFixed(2)),
        matchingInterests: matchingInterests.length ? matchingInterests : [dept.shortName],
        matchingSkills,
        skillsToImprove: skillsToImprove.length ? skillsToImprove : dept.softSkills.slice(0, 2),
        explanation: `Your weighted answers aligned ${pct}% with ${dept.name}, driven by ${
          matchingInterests.length ? matchingInterests.join(", ") : dept.shortName
        }.`,
        suggestedCerts: deptCerts,
        relatedRoles: deptRoles
      };
    })
    .sort((a, b) => b.matchPct - a.matchPct || a.id.localeCompare(b.id));

  const deptRawLookup = deptRaw;
  const deptMaxLookup = deptMax;

  const rankedRoles = roles
    .map((role) => {
      const dRaw = deptRawLookup[role.deptId] || 0;
      const dMax = deptMaxLookup[role.deptId] || 1;
      const rBoost = roleBoostRaw[role.id] || 0;
      const rMax = roleBoostMax[role.id] || 0;

      // Blend department affinity (55%) + direct role alignment (45% when role has direct boosts)
      const deptRatio = dRaw / dMax;
      const roleRatio = rMax > 0 ? rBoost / rMax : deptRatio;
      const blendedRatio = rMax > 0 ? deptRatio * 0.55 + roleRatio * 0.45 : deptRatio * 0.85;
      const pct = Math.min(100, Math.max(0, Math.round(blendedRatio * 100)));

      const matchingInterests = chosenCategories
        .filter((c) => (c.deptScores[role.deptId] || 0) >= 3)
        .map((c) => c.category)
        .slice(0, 4);

      const roleCerts = certifications
        .filter((c) => (role.certificationIds || []).includes(c.id))
        .slice(0, 3);

      return {
        kind: "role",
        id: role.id,
        title: role.title,
        deptId: role.deptId,
        departmentName: role.departmentName,
        accent: role.accent,
        careerLevel: role.careerLevel,
        workStyle: role.workStyle,
        minSalaryINR: role.minSalaryINR,
        salaryBands: role.salaryBands,
        technicalSkills: role.technicalSkills,
        industrySectors: role.industrySectors,
        certificationIds: role.certificationIds,
        matchPct: pct,
        rawScore: Number((blendedRatio * 100).toFixed(2)),
        matchingInterests: matchingInterests.length ? matchingInterests : [role.departmentName],
        matchingSkills: role.technicalSkills.slice(0, 3),
        skillsToImprove: [...role.technicalSkills.slice(3, 5), role.softSkills[0]].filter(Boolean),
        explanation: `Matched ${pct}% based on your ${role.departmentName} alignment and direct fit with ${role.tools.slice(0, 2).join(" & ")}.`,
        suggestedCerts: roleCerts,
        relatedRoles: (role.relatedRoleIds || [])
          .map((rid) => roles.find((x) => x.id === rid))
          .filter(Boolean)
          .slice(0, 3)
      };
    })
    .sort((a, b) => b.matchPct - a.matchPct || a.id.localeCompare(b.id));

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const strongestCategories = sortedCategories.slice(0, 3).map(([cat]) => cat);
  const improvementAreas = sortedCategories.slice(-2).map(([cat]) => cat);
  const topSkills = Object.entries(matchedSkillWeights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([sk]) => sk);

  return {
    topDepartments: rankedDepartments.slice(0, 3),
    allDepartments: rankedDepartments,
    topRoles: rankedRoles.slice(0, 3),
    allRoles: rankedRoles,
    strongestCategories,
    improvementAreas,
    topSkills,
    computedAt: new Date().toISOString()
  };
}

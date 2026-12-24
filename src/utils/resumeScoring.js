/**
 * Pure transparent candidate-to-job relevance scoring engine.
 * Protected demographic traits are NEVER used in candidate scoring.
 */

export function scoreCandidateAgainstJob(candidate, job, weights = { skills: 55, qualification: 20, experience: 25 }) {
  if (!candidate || !job) {
    return { valid: false, error: "Candidate profile and job description are required." };
  }
  const wSum = Number(weights.skills) + Number(weights.qualification) + Number(weights.experience);
  if (!Number.isFinite(wSum) || Math.abs(wSum - 100) > 0.01) {
    return { valid: false, error: "Scoring weights must sum to 100%." };
  }

  const reqSkills = [...(job.requiredTechnicalSkills || []), ...(job.requiredSoftSkills || [])];
  const candSkills = new Set((candidate.skills || []).map((s) => s.toLowerCase()));
  const matchedSkills = reqSkills.filter((s) => candSkills.has(s.toLowerCase()));
  const missingSkills = reqSkills.filter((s) => !candSkills.has(s.toLowerCase()));

  const skillMatchPct = reqSkills.length > 0 ? Math.round((matchedSkills.length / reqSkills.length) * 100) : 100;

  const qualStr = String(candidate.qualification || "").toLowerCase();
  const reqQualStr = String(job.requiredQualification || "b.com").toLowerCase();
  const qualificationMatchPct = qualStr.includes(reqQualStr)
    ? 100
    : qualStr.includes("bba") || qualStr.includes("ba") || qualStr.includes("ca") || qualStr.includes("cma")
    ? 65
    : 40;

  const reqExp = Number(job.minExperienceYears) || 0;
  const candExp = Math.max(0, Number(candidate.experienceYears) || 0);
  let experienceMatchPct = 100;
  if (reqExp > 0) {
    experienceMatchPct = Math.min(100, Math.round((candExp / reqExp) * 100));
  }

  const overallScore = Math.round(
    (skillMatchPct * Number(weights.skills) +
      qualificationMatchPct * Number(weights.qualification) +
      experienceMatchPct * Number(weights.experience)) /
      100
  );

  return {
    valid: true,
    error: null,
    candidateId: candidate.id,
    skillMatchPct,
    qualificationMatchPct,
    experienceMatchPct,
    overallScore,
    matchedSkills,
    missingSkills,
    recommendedStatus: overallScore >= 75 ? "Shortlist" : overallScore >= 55 ? "Waitlist / Review" : "Not Matched to JD"
  };
}

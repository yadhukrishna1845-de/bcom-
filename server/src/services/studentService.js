export function createStudentService(db, authService) {
  function buildLabProgressMap(userId) {
    const rows = db
      .prepare("SELECT * FROM lab_attempts WHERE user_id = ? ORDER BY completed_at DESC, id DESC")
      .all(userId);
    const map = {};
    for (const r of rows) {
      if (!map[r.lab_id]) {
        map[r.lab_id] = {
          labId: r.lab_id,
          labName: r.lab_name,
          byDifficulty: {},
          history: []
        };
      }
      const entry = map[r.lab_id];
      const diff = String(r.difficulty || "easy").toLowerCase();
      if (entry.history.length < 25) {
        entry.history.push({
          difficulty: diff,
          score: r.score,
          accuracy: r.accuracy,
          hintsUsed: r.hints_used,
          timeTakenSec: r.time_taken_sec,
          completedAt: r.completed_at
        });
      }
      const prevDiff = entry.byDifficulty[diff];
      if (!prevDiff) {
        entry.byDifficulty[diff] = {
          labId: r.lab_id,
          labName: r.lab_name,
          difficulty: diff,
          latestScore: r.score,
          bestScore: r.score,
          completionPct: r.completion_pct,
          accuracy: r.accuracy,
          attempts: 1,
          hintsUsed: r.hints_used,
          timeTakenSec: r.time_taken_sec,
          completedAt: r.completed_at
        };
      } else {
        prevDiff.bestScore = Math.max(prevDiff.bestScore, r.score);
        prevDiff.completionPct = Math.max(prevDiff.completionPct, r.completion_pct);
        prevDiff.attempts += 1;
      }
    }
    return map;
  }

  function buildLabScoresSummary(labProgressMap) {
    const out = {};
    for (const [labId, prog] of Object.entries(labProgressMap)) {
      const diffs = Object.values(prog.byDifficulty || {});
      if (diffs.length === 0) continue;
      let best = 0;
      let attempts = 0;
      let latest = prog.history?.[0]?.score ?? 0;
      let updatedAt = prog.history?.[0]?.completedAt ?? new Date().toISOString();
      for (const d of diffs) {
        if (d.bestScore > best) best = d.bestScore;
        attempts += d.attempts;
      }
      out[labId] = { best, latest, attempts, updatedAt };
    }
    return out;
  }

  function buildCompanyCaseMap(userId) {
    const rows = db
      .prepare("SELECT * FROM company_case_attempts WHERE user_id = ? ORDER BY completed_at DESC, id DESC")
      .all(userId);
    const out = {};
    for (const r of rows) {
      if (!out[r.company_id]) {
        out[r.company_id] = {
          bestScore: r.score,
          latestScore: r.score,
          correctCount: r.correct_count,
          totalCount: r.total_count,
          attempts: 1,
          updatedAt: r.completed_at
        };
      } else {
        out[r.company_id].bestScore = Math.max(out[r.company_id].bestScore, r.score);
        out[r.company_id].attempts += 1;
      }
    }
    return out;
  }

  function insertActivity(userId, act) {
    const now = act.timestamp || new Date().toISOString();
    const score =
      act.score !== undefined && act.score !== null && Number.isFinite(Number(act.score))
        ? Math.max(0, Math.min(100, Math.round(Number(act.score))))
        : null;
    db.prepare(
      `INSERT INTO activity_logs (client_id, user_id, type, entity_id, title, category, dept_id, score, status, path, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      act.id || `act-${Date.now()}`,
      userId,
      String(act.type || "activity"),
      String(act.entityId || ""),
      String(act.title || "Learning Activity").slice(0, 140),
      String(act.category || "General").slice(0, 60),
      String(act.deptId || "").slice(0, 40),
      score,
      String(act.status || "Completed").slice(0, 40),
      String(act.path || "/dashboard").slice(0, 140),
      now
    );
  }

  function getHydratedState(userId) {
    const user = authService.getUserById(userId);
    if (!user) return null;

    const savedRows = db
      .prepare("SELECT role_id FROM saved_roles WHERE user_id = ? ORDER BY created_at ASC")
      .all(userId);
    const savedRoleIds = savedRows.map((r) => r.role_id);

    const labProgress = buildLabProgressMap(userId);
    const labScores = buildLabScoresSummary(labProgress);

    const examHistory = db
      .prepare("SELECT * FROM exam_attempts WHERE user_id = ? ORDER BY submitted_at DESC, id DESC LIMIT 30")
      .all(userId)
      .map((r) => ({
        attemptId: r.attempt_id,
        examId: r.exam_id,
        examName: r.exam_name,
        mode: r.mode,
        netScore: r.net_score,
        maxMarks: r.max_marks,
        accuracyPct: r.accuracy_pct,
        normalizedPct: r.normalized_pct,
        correctCount: r.correct_count,
        incorrectCount: r.incorrect_count,
        unattemptedCount: r.unattempted_count,
        negativeMarksDeducted: r.negative_marks_deducted,
        timeSpentSec: r.time_spent_sec,
        submittedAt: r.submitted_at
      }));

    const companyCaseProgress = buildCompanyCaseMap(userId);

    const activities = db
      .prepare("SELECT * FROM activity_logs WHERE user_id = ? ORDER BY timestamp DESC, id DESC LIMIT 120")
      .all(userId)
      .map((a) => ({
        id: a.client_id || `db-${a.id}`,
        type: a.type,
        entityId: a.entity_id,
        title: a.title,
        category: a.category,
        deptId: a.dept_id,
        score: a.score,
        status: a.status,
        path: a.path,
        timestamp: a.timestamp
      }));

    const latestFinder = db
      .prepare("SELECT * FROM career_finder_results WHERE user_id = ? ORDER BY completed_at DESC, id DESC LIMIT 1")
      .get(userId);

    const careerFinderResult = latestFinder
      ? {
          topRoles: JSON.parse(latestFinder.top_roles_json),
          topDepartments: JSON.parse(latestFinder.top_departments_json),
          completedAt: latestFinder.completed_at
        }
      : null;

    const achievements = db
      .prepare("SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC")
      .all(userId)
      .map((a) => ({ id: a.achievement_id, unlockedAt: a.unlocked_at }));

    return {
      user,
      savedRoleIds,
      labScores,
      labProgress,
      examHistory,
      companyCaseProgress,
      dashboardData: {
        version: 1,
        profile: {
          displayName: user.displayName,
          createdAt: user.createdAt
        },
        activities,
        careerFinderResult,
        achievements,
        preferences: user.preferences,
        lastActiveAt: activities[0]?.timestamp || user.createdAt
      }
    };
  }

  return {
    getHydratedState,

    toggleSavedRole(userId, roleId) {
      const existing = db
        .prepare("SELECT id FROM saved_roles WHERE user_id = ? AND role_id = ?")
        .get(userId, roleId);
      const now = new Date().toISOString();
      let saved = false;
      if (existing) {
        db.prepare("DELETE FROM saved_roles WHERE id = ?").run(existing.id);
      } else {
        db.prepare("INSERT INTO saved_roles (user_id, role_id, created_at) VALUES (?, ?, ?)").run(
          userId,
          roleId,
          now
        );
        saved = true;
        insertActivity(userId, {
          type: "role_saved",
          entityId: roleId,
          title: `Saved role: ${roleId}`,
          category: "Career Shortlist",
          path: `/roles/${roleId}`,
          timestamp: now
        });
      }
      const savedRoleIds = db
        .prepare("SELECT role_id FROM saved_roles WHERE user_id = ? ORDER BY created_at ASC")
        .all(userId)
        .map((r) => r.role_id);
      return { saved, savedRoleIds };
    },

    saveLabAttempt(userId, payload) {
      const now = payload.completedAt || new Date().toISOString();
      const score = Math.max(0, Math.min(100, Math.round(Number(payload.score) || 0)));
      const accuracy = Math.max(0, Math.min(100, Math.round(Number(payload.accuracy) || 0)));
      const completionPct = Math.max(0, Math.min(100, Math.round(Number(payload.completionPct) || 100)));
      const difficulty = ["easy", "medium", "hard"].includes(String(payload.difficulty).toLowerCase())
        ? String(payload.difficulty).toLowerCase()
        : "easy";

      db.prepare(
        `INSERT INTO lab_attempts (user_id, lab_id, lab_name, difficulty, score, accuracy, completion_pct, hints_used, time_taken_sec, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        payload.labId,
        payload.labName || payload.labId,
        difficulty,
        score,
        accuracy,
        completionPct,
        Math.max(0, Math.floor(Number(payload.hintsUsed) || 0)),
        Math.max(0, Math.round(Number(payload.timeTakenSec) || 0)),
        now
      );

      insertActivity(userId, {
        type: "lab_completed",
        entityId: payload.labId,
        title: payload.labName || payload.labId,
        category: payload.category || payload.deptId || "Practice Lab",
        deptId: payload.deptId || "",
        score,
        status: "Completed",
        path: `/labs/${payload.labId}`,
        timestamp: now
      });

      const labProgress = buildLabProgressMap(userId);
      return {
        lab: labProgress[payload.labId] || null,
        labProgress,
        labScores: buildLabScoresSummary(labProgress)
      };
    },

    resetLabProgress(userId, labId) {
      if (labId) {
        db.prepare("DELETE FROM lab_attempts WHERE user_id = ? AND lab_id = ?").run(userId, labId);
      } else {
        db.prepare("DELETE FROM lab_attempts WHERE user_id = ?").run(userId);
      }
      const labProgress = buildLabProgressMap(userId);
      return { labProgress, labScores: buildLabScoresSummary(labProgress) };
    },

    saveExamAttempt(userId, record) {
      const now = record.submittedAt || new Date().toISOString();
      db.prepare(
        `INSERT OR IGNORE INTO exam_attempts
          (user_id, attempt_id, exam_id, exam_name, mode, net_score, max_marks, accuracy_pct, normalized_pct, correct_count, incorrect_count, unattempted_count, negative_marks_deducted, time_spent_sec, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        record.attemptId,
        record.examId,
        record.examName,
        record.mode || "timed",
        Number(record.netScore) || 0,
        Number(record.maxMarks) || 0,
        Math.round(Number(record.accuracyPct) || 0),
        Math.round(Number(record.normalizedPct) || 0),
        Math.round(Number(record.correctCount) || 0),
        Math.round(Number(record.incorrectCount) || 0),
        Math.round(Number(record.unattemptedCount) || 0),
        Number(record.negativeMarksDeducted) || 0,
        Math.round(Number(record.timeSpentSec) || 0),
        now
      );

      insertActivity(userId, {
        type: "mock_exam_submitted",
        entityId: record.examId,
        title: record.examName,
        category: "Government Sector",
        deptId: "government",
        score: Math.round(Number(record.normalizedPct) || 0),
        status: "Submitted",
        path: "/labs/mock-exam",
        timestamp: now
      });

      return getHydratedState(userId).examHistory;
    },

    saveCompanyCaseAttempt(userId, payload) {
      const now = new Date().toISOString();
      const score = Math.max(0, Math.min(100, Math.round(Number(payload.score) || 0)));
      db.prepare(
        `INSERT INTO company_case_attempts (user_id, company_id, score, correct_count, total_count, completed_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        payload.companyId,
        score,
        Math.round(Number(payload.correctCount) || 0),
        Math.round(Number(payload.totalCount) || 0),
        now
      );

      insertActivity(userId, {
        type: "company_case_completed",
        entityId: payload.companyId,
        title: `Case Questions: ${payload.companyName || payload.companyId}`,
        category: "Company Library",
        score,
        status: "Completed",
        path: `/companies/${payload.companyId}`,
        timestamp: now
      });

      return buildCompanyCaseMap(userId);
    },

    saveCareerFinderResult(userId, payload) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO career_finder_results (user_id, top_roles_json, top_departments_json, answers_json, completed_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(
        userId,
        JSON.stringify(payload.topRoles || []),
        JSON.stringify(payload.topDepartments || []),
        JSON.stringify(payload.answers || {}),
        now
      );

      insertActivity(userId, {
        type: "career_finder_completed",
        entityId: "career-finder-15q",
        title: "Career Finder (15-Question Assessment)",
        category: "Career Discovery",
        deptId: payload.topDepartments?.[0]?.id || "",
        status: "Completed",
        path: "/career-finder",
        timestamp: now
      });

      return {
        topRoles: payload.topRoles || [],
        topDepartments: payload.topDepartments || [],
        completedAt: now
      };
    },

    syncAchievements(userId, ids = []) {
      const now = new Date().toISOString();
      const stmt = db.prepare(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, ?)"
      );
      for (const id of ids) {
        if (typeof id === "string" && id.trim()) {
          stmt.run(userId, id.trim(), now);
        }
      }
      return db
        .prepare("SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC")
        .all(userId)
        .map((a) => ({ id: a.achievement_id, unlockedAt: a.unlocked_at }));
    },

    recordActivity(userId, activity) {
      insertActivity(userId, activity);
      return getHydratedState(userId).dashboardData.activities;
    },

    resetStudentData(userId, mode = "analytics") {
      db.exec("BEGIN");
      try {
        db.prepare("DELETE FROM activity_logs WHERE user_id = ?").run(userId);
        db.prepare("DELETE FROM user_achievements WHERE user_id = ?").run(userId);
        if (mode === "all") {
          db.prepare("DELETE FROM saved_roles WHERE user_id = ?").run(userId);
          db.prepare("DELETE FROM lab_attempts WHERE user_id = ?").run(userId);
          db.prepare("DELETE FROM exam_attempts WHERE user_id = ?").run(userId);
          db.prepare("DELETE FROM company_case_attempts WHERE user_id = ?").run(userId);
          db.prepare("DELETE FROM career_finder_results WHERE user_id = ?").run(userId);
          db.prepare("DELETE FROM chat_messages WHERE user_id = ?").run(userId);
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      return getHydratedState(userId);
    },

    logChatMessage({ userId = null, sessionId, role, text, pageContext = "/" }) {
      const now = new Date().toISOString();
      db.prepare(
        "INSERT INTO chat_messages (user_id, session_id, role, text, page_context, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).run(userId || null, String(sessionId || "default"), String(role), String(text), String(pageContext), now);
    },

    getChatHistory(userId, limit = 50) {
      return db
        .prepare("SELECT id, session_id, role, text, page_context, created_at FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT ?")
        .all(userId, limit);
    },

    getReadOnlySantaSnapshot(userId) {
      if (!userId) return null;
      const user = authService.getUserById(userId);
      if (!user) return null;

      const labProgress = buildLabProgressMap(userId);
      const completedLabs = Object.values(labProgress).map((lp) => {
        const tiers = Object.values(lp.byDifficulty || {});
        const bestScore = tiers.length ? Math.max(...tiers.map((t) => Number(t.bestScore) || 0)) : 0;
        const latestScore = lp.history?.[0]?.score ?? bestScore;
        return {
          labId: lp.labId,
          labName: lp.labName,
          bestScore,
          latestScore,
          attempts: lp.history?.length || 0
        };
      });

      const weakAreas = completedLabs
        .filter((l) => l.latestScore < 70 || l.bestScore < 70)
        .sort((a, b) => a.latestScore - b.latestScore)
        .slice(0, 5);

      const savedRoles = db
        .prepare("SELECT role_id FROM saved_roles WHERE user_id = ? ORDER BY created_at DESC LIMIT 10")
        .all(userId)
        .map((r) => r.role_id);

      const latestCareerRow = db
        .prepare("SELECT top_roles_json, top_departments_json FROM career_finder_results WHERE user_id = ? ORDER BY completed_at DESC LIMIT 1")
        .get(userId);

      const recentExams = db
        .prepare("SELECT exam_name, normalized_pct, accuracy_pct FROM exam_attempts WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 3")
        .all(userId);

      return {
        displayName: user.displayName,
        primaryTrack: user.primaryTrack,
        completedLabsCount: completedLabs.length,
        completedLabs: completedLabs.slice(0, 10),
        weakAreas,
        savedRoles,
        latestCareerTopRoles: latestCareerRow ? JSON.parse(latestCareerRow.top_roles_json).slice(0, 3) : [],
        recentExams
      };
    }
  };
}

function safeParse(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function createAcademicService(db, syllabusService) {
  function getDefaultProfile(userId) {
    return {
      userId,
      admissionYear: "2026-27",
      syllabusVersionCode: "uoc-bcom-hons-2026-27",
      semester: 1,
      pathwayId: "honours-4yr",
      majorSubject: "Commerce (B.Com Honours)",
      minorGroup: "",
      minorSubgroup: "",
      selectedElectives: [],
      learningLanguage: "en",
      explanationMode: "student",
      updatedAt: null
    };
  }

  return {
    getProfile(userId) {
      const row = db.prepare("SELECT * FROM student_academic_profiles WHERE user_id = ?").get(userId);
      if (!row) return getDefaultProfile(userId);
      return {
        userId: row.user_id,
        admissionYear: row.admission_year,
        syllabusVersionCode: row.syllabus_version_code,
        semester: row.semester,
        pathwayId: row.pathway_id,
        majorSubject: row.major_subject,
        minorGroup: row.minor_group,
        minorSubgroup: row.minor_subgroup,
        selectedElectives: safeParse(row.selected_electives_json, []),
        learningLanguage: row.learning_language,
        explanationMode: row.explanation_mode,
        updatedAt: row.updated_at
      };
    },

    updateProfile(userId, patch = {}) {
      const cur = this.getProfile(userId);
      const nextAdmissionYear = String(patch.admissionYear || cur.admissionYear).trim();

      // Automatically resolve applicable syllabus version from admission_year_mappings
      let resolvedVer = cur.syllabusVersionCode;
      if (patch.admissionYear || patch.syllabusVersionCode) {
        const mapped = db
          .prepare("SELECT syllabus_version_code FROM admission_year_mappings WHERE admission_year = ?")
          .get(nextAdmissionYear);
        if (patch.syllabusVersionCode) {
          resolvedVer = syllabusService.resolveVersionCode(patch.syllabusVersionCode) || resolvedVer;
        } else if (mapped) {
          resolvedVer = mapped.syllabus_version_code;
        }
      }

      const now = new Date().toISOString();
      const next = {
        admissionYear: nextAdmissionYear,
        syllabusVersionCode: resolvedVer,
        semester: Math.max(1, Math.min(8, Number(patch.semester ?? cur.semester) || 1)),
        pathwayId: ["degree-3yr", "honours-4yr", "honours-research-4yr"].includes(patch.pathwayId)
          ? patch.pathwayId
          : cur.pathwayId,
        majorSubject: String(patch.majorSubject ?? cur.majorSubject).slice(0, 120),
        minorGroup: String(patch.minorGroup ?? cur.minorGroup).slice(0, 80),
        minorSubgroup: String(patch.minorSubgroup ?? cur.minorSubgroup).slice(0, 80),
        selectedElectives: Array.isArray(patch.selectedElectives)
          ? patch.selectedElectives.slice(0, 12).map(String)
          : cur.selectedElectives,
        learningLanguage: ["en", "ml", "simple_en", "en_ml"].includes(patch.learningLanguage)
          ? patch.learningLanguage
          : cur.learningLanguage,
        explanationMode: ["beginner", "student", "detailed", "practical", "exam_prep"].includes(patch.explanationMode)
          ? patch.explanationMode
          : cur.explanationMode
      };

      db.prepare(
        `INSERT INTO student_academic_profiles (
           user_id, admission_year, syllabus_version_code, semester, pathway_id,
           major_subject, minor_group, minor_subgroup, selected_electives_json,
           learning_language, explanation_mode, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           admission_year = excluded.admission_year,
           syllabus_version_code = excluded.syllabus_version_code,
           semester = excluded.semester,
           pathway_id = excluded.pathway_id,
           major_subject = excluded.major_subject,
           minor_group = excluded.minor_group,
           minor_subgroup = excluded.minor_subgroup,
           selected_electives_json = excluded.selected_electives_json,
           learning_language = excluded.learning_language,
           explanation_mode = excluded.explanation_mode,
           updated_at = excluded.updated_at`
      ).run(
        userId,
        next.admissionYear,
        next.syllabusVersionCode,
        next.semester,
        next.pathwayId,
        next.majorSubject,
        next.minorGroup,
        next.minorSubgroup,
        JSON.stringify(next.selectedElectives),
        next.learningLanguage,
        next.explanationMode,
        now
      );

      return this.getProfile(userId);
    },

    recordLessonProgress(userId, payload) {
      const versionCode = syllabusService.resolveVersionCode(payload.versionCode) || this.getProfile(userId).syllabusVersionCode;
      const now = new Date().toISOString();
      const status = ["opened", "completed", "revised"].includes(payload.status) ? payload.status : "opened";
      const existing = db
        .prepare(
          `SELECT * FROM lesson_progress
           WHERE user_id = ? AND version_code = ? AND course_code = ? AND module_no = ? AND topic_key = ?`
        )
        .get(userId, versionCode, payload.courseCode, payload.moduleNo, payload.topicKey);

      if (existing) {
        const nextStatus =
          existing.status === "completed" && status === "opened" ? "completed" : status === "revised" ? "completed" : status;
        const nextRev = status === "revised" ? (existing.revision_count || 0) + 1 : existing.revision_count || 0;
        const completedAt = nextStatus === "completed" ? existing.completed_at || now : existing.completed_at;
        db.prepare(
          `UPDATE lesson_progress
           SET status = ?, mode_used = ?, language_used = ?, revision_count = ?, completed_at = ?
           WHERE id = ?`
        ).run(
          nextStatus,
          payload.modeUsed || existing.mode_used,
          payload.languageUsed || existing.language_used,
          nextRev,
          completedAt,
          existing.id
        );
      } else {
        db.prepare(
          `INSERT INTO lesson_progress (
             user_id, version_code, course_id, course_code, module_no, topic_key,
             status, mode_used, language_used, revision_count, opened_at, completed_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          userId,
          versionCode,
          payload.courseId || "",
          payload.courseCode,
          payload.moduleNo,
          payload.topicKey,
          status === "revised" ? "completed" : status,
          payload.modeUsed || "student",
          payload.languageUsed || "en",
          status === "revised" ? 1 : 0,
          now,
          status === "completed" || status === "revised" ? now : null
        );
      }

      if (status === "completed") {
        db.prepare(
          `INSERT INTO activity_logs (user_id, type, entity_id, title, category, dept_id, score, status, path, timestamp)
           VALUES (?, 'lesson', ?, ?, 'Theory Learning', 'academics', NULL, 'Completed', ?, ?)`
        ).run(
          userId,
          `${payload.courseCode}-${payload.moduleNo}-${payload.topicKey}`,
          `Completed ${payload.courseCode} Mod ${payload.moduleNo}: ${String(payload.topicKey).slice(0, 50)}`,
          `/theory?course=${encodeURIComponent(payload.courseCode)}`,
          now
        );
      }

      return this.listLessonProgress(userId, versionCode, payload.courseCode);
    },

    listLessonProgress(userId, versionCode, courseCode = null) {
      const code = syllabusService.resolveVersionCode(versionCode) || this.getProfile(userId).syllabusVersionCode;
      if (courseCode) {
        return db
          .prepare("SELECT * FROM lesson_progress WHERE user_id = ? AND version_code = ? AND course_code = ? ORDER BY opened_at DESC")
          .all(userId, code, courseCode);
      }
      return db
        .prepare("SELECT * FROM lesson_progress WHERE user_id = ? AND version_code = ? ORDER BY opened_at DESC")
        .all(userId, code);
    },

    saveSubjectLabAttempt(userId, payload) {
      const versionCode = syllabusService.resolveVersionCode(payload.versionCode) || this.getProfile(userId).syllabusVersionCode;
      const now = new Date().toISOString();
      const prev = db
        .prepare("SELECT COUNT(*) AS cnt FROM subject_lab_attempts WHERE user_id = ? AND version_code = ? AND lab_id = ?")
        .get(userId, versionCode, payload.labId)?.cnt || 0;
      const attemptNo = prev + 1;

      db.prepare(
        `INSERT INTO subject_lab_attempts (
           user_id, version_code, lab_id, course_code, module_no, difficulty,
           score, max_score, accuracy_pct, passed, answer_json, feedback_json, attempt_no, completed_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        versionCode,
        payload.labId,
        payload.courseCode || "",
        payload.moduleNo || "",
        payload.difficulty || "easy",
        Number(payload.score) || 0,
        Number(payload.maxScore) || 100,
        Math.round(Number(payload.accuracyPct ?? payload.score) || 0),
        payload.passed ? 1 : 0,
        JSON.stringify(payload.answers || {}),
        JSON.stringify(payload.feedback || {}),
        attemptNo,
        now
      );

      db.prepare(
        `INSERT INTO activity_logs (user_id, type, entity_id, title, category, dept_id, score, status, path, timestamp)
         VALUES (?, 'subject_lab', ?, ?, 'Practical Lab', ?, ?, ?, '/practical-labs', ?)`
      ).run(
        userId,
        payload.labId,
        `Lab ${payload.labTitle || payload.labId} (${payload.courseCode || "B.Com"})`,
        payload.courseCode || "lab",
        Math.round(Number(payload.score) || 0),
        payload.passed ? "Completed" : "Attempted",
        now
      );

      return this.listSubjectLabHistory(userId, versionCode);
    },

    listSubjectLabHistory(userId, versionCode = null) {
      const code = syllabusService.resolveVersionCode(versionCode) || this.getProfile(userId).syllabusVersionCode;
      const rows = db
        .prepare("SELECT * FROM subject_lab_attempts WHERE user_id = ? AND version_code = ? ORDER BY completed_at DESC, id DESC")
        .all(userId, code);
      const summary = {};
      for (const r of rows) {
        if (!summary[r.lab_id]) {
          summary[r.lab_id] = {
            labId: r.lab_id,
            courseCode: r.course_code,
            bestScore: r.score,
            latestScore: r.score,
            attempts: 1,
            passed: Boolean(r.passed),
            lastDifficulty: r.difficulty,
            lastCompletedAt: r.completed_at
          };
        } else {
          summary[r.lab_id].bestScore = Math.max(summary[r.lab_id].bestScore, r.score);
          summary[r.lab_id].attempts += 1;
          summary[r.lab_id].passed = summary[r.lab_id].passed || Boolean(r.passed);
        }
      }
      return {
        summary,
        attempts: rows.slice(0, 60).map((r) => ({
          id: r.id,
          labId: r.lab_id,
          courseCode: r.course_code,
          moduleNo: r.module_no,
          difficulty: r.difficulty,
          score: r.score,
          maxScore: r.max_score,
          accuracyPct: r.accuracy_pct,
          passed: Boolean(r.passed),
          attemptNo: r.attempt_no,
          feedback: safeParse(r.feedback_json, {}),
          completedAt: r.completed_at
        }))
      };
    },

    saveAssessment(userId, payload) {
      const versionCode = syllabusService.resolveVersionCode(payload.versionCode) || this.getProfile(userId).syllabusVersionCode;
      const now = new Date().toISOString();
      const attemptId = payload.attemptId || `assess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const totalMarks = Math.max(1, Number(payload.totalMarks) || 10);
      const marksObtained = Number(payload.marksObtained) || 0;
      const percentage = Math.max(0, Math.min(100, Math.round((marksObtained / totalMarks) * 100)));

      db.prepare(
        `INSERT OR REPLACE INTO syllabus_assessments (
           user_id, attempt_id, version_code, assessment_type, course_code, module_no,
           title, total_marks, marks_obtained, percentage, correct_count, incorrect_count,
           unanswered_count, breakdown_json, source_label, time_spent_sec, submitted_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        attemptId,
        versionCode,
        payload.assessmentType || "topic_test",
        payload.courseCode || "",
        payload.moduleNo || "",
        payload.title || "Practice Assessment",
        totalMarks,
        marksObtained,
        percentage,
        Number(payload.correctCount) || 0,
        Number(payload.incorrectCount) || 0,
        Number(payload.unansweredCount) || 0,
        JSON.stringify(payload.breakdown || {}),
        payload.sourceLabel || "COMMERCIA Practice Assessment (Not Official University Marks)",
        Number(payload.timeSpentSec) || 0,
        now
      );

      db.prepare(
        `INSERT INTO activity_logs (user_id, type, entity_id, title, category, dept_id, score, status, path, timestamp)
         VALUES (?, 'assessment', ?, ?, 'Assessment', ?, ?, 'Completed', '/assessments', ?)`
      ).run(
        userId,
        attemptId,
        payload.title || "Practice Assessment",
        payload.courseCode || "exam",
        percentage,
        now
      );

      return this.listAssessments(userId, versionCode);
    },

    listAssessments(userId, versionCode = null) {
      const code = syllabusService.resolveVersionCode(versionCode) || this.getProfile(userId).syllabusVersionCode;
      return db
        .prepare("SELECT * FROM syllabus_assessments WHERE user_id = ? AND version_code = ? ORDER BY submitted_at DESC LIMIT 80")
        .all(userId, code)
        .map((r) => ({
          id: r.id,
          attemptId: r.attempt_id,
          versionCode: r.version_code,
          assessmentType: r.assessment_type,
          courseCode: r.course_code,
          moduleNo: r.module_no,
          title: r.title,
          totalMarks: r.total_marks,
          marksObtained: r.marks_obtained,
          percentage: r.percentage,
          correctCount: r.correct_count,
          incorrectCount: r.incorrect_count,
          unansweredCount: r.unanswered_count,
          breakdown: safeParse(r.breakdown_json, {}),
          sourceLabel: r.source_label,
          timeSpentSec: r.time_spent_sec,
          submittedAt: r.submitted_at
        }));
    },

    listAssignments({ versionCode, courseCode, userId } = {}) {
      const code = syllabusService.resolveVersionCode(versionCode);
      const clauses = ["approved = 1"];
      const params = [];
      if (code) {
        clauses.push("version_code = ?");
        params.push(code);
      }
      if (courseCode) {
        clauses.push("UPPER(course_code) = ?");
        params.push(String(courseCode).toUpperCase());
      }
      const rows = db
        .prepare(`SELECT * FROM assignments WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC`)
        .all(...params);

      let subMap = {};
      if (userId) {
        const subs = db
          .prepare("SELECT * FROM assignment_submissions WHERE user_id = ? ORDER BY submitted_at DESC")
          .all(userId);
        for (const s of subs) {
          if (!subMap[s.assignment_id]) subMap[s.assignment_id] = s;
        }
      }

      return rows.map((r) => {
        const sub = subMap[r.id];
        return {
          id: r.id,
          versionCode: r.version_code,
          courseCode: r.course_code,
          moduleNo: r.module_no,
          title: r.title,
          assignmentType: r.assignment_type,
          objective: r.objective,
          instructions: r.instructions,
          submissionFormat: r.submission_format,
          dueDate: r.due_date,
          maxMarks: r.max_marks,
          rubric: safeParse(r.rubric_json, []),
          createdAt: r.created_at,
          mySubmission: sub
            ? {
                id: sub.id,
                contentText: sub.content_text,
                attachmentName: sub.attachment_name,
                status: sub.status,
                aiFeedbackText: sub.ai_feedback_text,
                instructorFeedback: sub.instructor_feedback,
                marksAwarded: sub.marks_awarded,
                submittedAt: sub.submitted_at,
                reviewedAt: sub.reviewed_at
              }
            : null
        };
      });
    },

    createAssignment(actor, payload) {
      const versionCode = syllabusService.resolveVersionCode(payload.versionCode);
      if (!versionCode) {
        const err = new Error("Invalid syllabus version.");
        err.status = 400;
        err.isPublic = true;
        throw err;
      }
      const now = new Date().toISOString();
      const res = db
        .prepare(
          `INSERT INTO assignments (
             version_code, course_code, module_no, title, assignment_type, objective,
             instructions, submission_format, due_date, max_marks, rubric_json, created_by, approved, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .run(
          versionCode,
          String(payload.courseCode || "").toUpperCase(),
          String(payload.moduleNo || "I"),
          String(payload.title || "Untitled Assignment").slice(0, 160),
          payload.assignmentType || "short_written",
          String(payload.objective || "").slice(0, 400),
          String(payload.instructions || "").slice(0, 2000),
          String(payload.submissionFormat || "Text / Report").slice(0, 80),
          payload.dueDate || null,
          Math.max(1, Math.min(100, Number(payload.maxMarks) || 20)),
          JSON.stringify(Array.isArray(payload.rubric) ? payload.rubric : []),
          actor.id,
          now
        );
      return db.prepare("SELECT * FROM assignments WHERE id = ?").get(Number(res.lastInsertRowid));
    },

    submitAssignment(userId, assignmentId, { contentText, attachmentName = "" }) {
      const assign = db.prepare("SELECT * FROM assignments WHERE id = ?").get(Number(assignmentId));
      if (!assign) {
        const err = new Error("Assignment not found.");
        err.status = 404;
        err.isPublic = true;
        throw err;
      }
      const now = new Date().toISOString();
      const words = String(contentText || "").trim().split(/\s+/).filter(Boolean).length;
      const aiNote =
        words < 40
          ? "AI Study Tip (not an official grade): Your response is quite brief. Add a clear definition, one practical example, and a short conclusion to strengthen it."
          : words < 150
          ? "AI Study Tip (not an official grade): Good start! Consider linking your answer directly to the relevant module concepts and adding numerical or business evidence."
          : "AI Study Tip (not an official grade): Well-developed length! Review structure (Introduction → Core Points → Example → Conclusion) before faculty grading.";

      const res = db
        .prepare(
          `INSERT INTO assignment_submissions (
             assignment_id, user_id, content_text, attachment_name, status, ai_feedback_text, submitted_at
           ) VALUES (?, ?, ?, ?, 'submitted', ?, ?)`
        )
        .run(
          assign.id,
          userId,
          String(contentText || "").slice(0, 12000),
          String(attachmentName || "").slice(0, 160),
          aiNote,
          now
        );

      return db.prepare("SELECT * FROM assignment_submissions WHERE id = ?").get(Number(res.lastInsertRowid));
    },

    listAllSubmissionsForFaculty() {
      return db
        .prepare(
          `SELECT s.*, a.title AS assignment_title, a.course_code, a.version_code, a.max_marks,
                  u.display_name AS student_name, u.email AS student_email
           FROM assignment_submissions s
           JOIN assignments a ON a.id = s.assignment_id
           JOIN users u ON u.id = s.user_id
           ORDER BY s.submitted_at DESC LIMIT 100`
        )
        .all()
        .map((r) => ({
          id: r.id,
          assignmentId: r.assignment_id,
          assignmentTitle: r.assignment_title,
          courseCode: r.course_code,
          versionCode: r.version_code,
          maxMarks: r.max_marks,
          studentName: r.student_name,
          studentEmail: r.student_email,
          contentText: r.content_text,
          attachmentName: r.attachment_name,
          status: r.status,
          aiFeedbackText: r.ai_feedback_text,
          instructorFeedback: r.instructor_feedback,
          marksAwarded: r.marks_awarded,
          submittedAt: r.submitted_at,
          reviewedAt: r.reviewed_at
        }));
    },

    reviewSubmission(reviewer, submissionId, { marksAwarded, instructorFeedback }) {
      const sub = db
        .prepare(
          `SELECT s.*, a.max_marks FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id WHERE s.id = ?`
        )
        .get(Number(submissionId));
      if (!sub) {
        const err = new Error("Submission not found.");
        err.status = 404;
        err.isPublic = true;
        throw err;
      }
      const marks = Math.max(0, Math.min(Number(sub.max_marks) || 100, Number(marksAwarded) || 0));
      const now = new Date().toISOString();
      db.prepare(
        `UPDATE assignment_submissions
         SET marks_awarded = ?, instructor_feedback = ?, status = 'reviewed', reviewed_by = ?, reviewed_at = ?
         WHERE id = ?`
      ).run(marks, String(instructorFeedback || "").slice(0, 2000), reviewer.id, now, sub.id);

      return db.prepare("SELECT * FROM assignment_submissions WHERE id = ?").get(sub.id);
    },

    addSupplementaryContent(actor, payload) {
      const versionCode = syllabusService.resolveVersionCode(payload.versionCode);
      const now = new Date().toISOString();
      const res = db
        .prepare(
          `INSERT INTO supplementary_content (
             version_code, course_code, module_no, title, content_type, body, source_label, created_by, approved, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          versionCode,
          String(payload.courseCode || "").toUpperCase(),
          String(payload.moduleNo || "I"),
          String(payload.title || "").slice(0, 160),
          String(payload.contentType || "note").slice(0, 40),
          String(payload.body || "").slice(0, 8000),
          String(payload.sourceLabel || "Faculty Supplementary Content (Not Official Syllabus)").slice(0, 120),
          actor.id,
          actor.role === "admin" ? 1 : 1,
          now
        );
      return db.prepare("SELECT * FROM supplementary_content WHERE id = ?").get(Number(res.lastInsertRowid));
    },

    getAcademicSummary(userId) {
      const profile = this.getProfile(userId);
      const verCode = profile.syllabusVersionCode;
      const lessons = this.listLessonProgress(userId, verCode);
      const labs = this.listSubjectLabHistory(userId, verCode);
      const assessments = this.listAssessments(userId, verCode);
      const assignments = this.listAssignments({ versionCode: verCode, userId });

      const semesterCourses = db
        .prepare("SELECT course_code, title, category, semester, credits FROM syllabus_courses WHERE version_code = ? AND semester = ?")
        .all(verCode, profile.semester);

      const completedLessons = lessons.filter((l) => l.status === "completed");
      const labsCompleted = Object.values(labs.summary).filter((l) => l.passed);

      // Compute course-wise progress & weak topics from real student records
      const courseScores = {};
      for (const a of assessments) {
        if (!a.courseCode) continue;
        courseScores[a.courseCode] = courseScores[a.courseCode] || [];
        courseScores[a.courseCode].push(a.percentage);
      }
      for (const l of Object.values(labs.summary)) {
        if (!l.courseCode) continue;
        courseScores[l.courseCode] = courseScores[l.courseCode] || [];
        courseScores[l.courseCode].push(l.bestScore);
      }

      const weakCourses = [];
      const strongCourses = [];
      for (const [code, arr] of Object.entries(courseScores)) {
        const avg = Math.round(arr.reduce((s, x) => s + x, 0) / arr.length);
        if (avg < 60) weakCourses.push({ courseCode: code, avgScore: avg });
        else if (avg >= 75) strongCourses.push({ courseCode: code, avgScore: avg });
      }

      const assessAvg = assessments.length
        ? Math.round(assessments.reduce((s, a) => s + a.percentage, 0) / assessments.length)
        : null;

      const labAvg = Object.keys(labs.summary).length
        ? Math.round(
            Object.values(labs.summary).reduce((s, l) => s + l.bestScore, 0) / Object.keys(labs.summary).length
          )
        : null;

      const submittedAssignments = assignments.filter((a) => a.mySubmission).length;

      return {
        profile,
        semesterCourseCount: semesterCourses.length,
        semesterCourses,
        theoryStats: {
          opened: lessons.length,
          completed: completedLessons.length,
          revised: lessons.reduce((s, l) => s + (l.revision_count || 0), 0)
        },
        practicalStats: {
          attempted: Object.keys(labs.summary).length,
          completed: labsCompleted.length,
          averageScore: labAvg,
          totalAttempts: labs.attempts.length
        },
        assessmentStats: {
          totalTaken: assessments.length,
          averagePercentage: assessAvg,
          recent: assessments.slice(0, 6)
        },
        assignmentStats: {
          total: assignments.length,
          submitted: submittedAssignments,
          pending: Math.max(0, assignments.length - submittedAssignments)
        },
        weakCourses,
        strongCourses,
        recentLabs: labs.attempts.slice(0, 6),
        recommendedNextCourse:
          weakCourses[0]?.courseCode ||
          semesterCourses.find((c) => !completedLessons.some((l) => l.course_code === c.course_code))?.course_code ||
          semesterCourses[0]?.course_code ||
          "COM1CJ101"
      };
    },

    getFacultyOverview() {
      const studentCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'").get()?.cnt || 0;
      const students = db
        .prepare("SELECT id, display_name, email FROM users WHERE role = 'student' ORDER BY id ASC LIMIT 50")
        .all()
        .map((u) => {
          const prof = this.getProfile(u.id);
          const assess = db
            .prepare("SELECT COUNT(*) AS cnt, AVG(percentage) AS avg_pct FROM syllabus_assessments WHERE user_id = ?")
            .get(u.id);
          const labs = db
            .prepare("SELECT COUNT(DISTINCT lab_id) AS cnt FROM subject_lab_attempts WHERE user_id = ? AND passed = 1")
            .get(u.id);
          return {
            id: u.id,
            displayName: u.display_name,
            email: u.email,
            admissionYear: prof.admissionYear,
            semester: prof.semester,
            versionCode: prof.syllabusVersionCode,
            assessmentsTaken: assess?.cnt || 0,
            avgScore: assess?.avg_pct ? Math.round(assess.avg_pct) : null,
            labsCompleted: labs?.cnt || 0
          };
        });

      return {
        studentCount,
        students,
        assignments: this.listAssignments({}),
        submissions: this.listAllSubmissionsForFaculty()
      };
    }
  };
}

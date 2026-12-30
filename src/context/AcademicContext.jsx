import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useApp } from "./AppContext";
import { academicApi, syllabusApi } from "../services/apiClient";

const STORAGE_KEY = "commercia_academic_profile_v1";

const DEFAULT_PROFILE = {
  admissionYear: "2026-27",
  syllabusVersionCode: "uoc-bcom-hons-2026-27",
  semester: 1,
  pathwayId: "honours-4yr",
  majorSubject: "Commerce (B.Com Honours)",
  minorGroup: "",
  minorSubgroup: "",
  selectedElectives: [],
  learningLanguage: "en",
  explanationMode: "student"
};

export const ADMISSION_BATCH_OPTIONS = [
  { value: "2024-25", label: "2024–25 Admission", defaultVersion: "uoc-bcom-hons-2024-25" },
  { value: "2025-26", label: "2025–26 Admission", defaultVersion: "uoc-bcom-hons-2024-25" },
  { value: "2026-27", label: "2026–27 Admission (Verify Flag)", defaultVersion: "uoc-bcom-hons-2026-27" }
];

export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "simple_en", label: "Simple English" },
  { value: "ml", label: "Malayalam (മലയാളം)" },
  { value: "en_ml", label: "English + Malayalam" }
];

export const EXPLANATION_MODES = [
  { value: "beginner", label: "Beginner" },
  { value: "student", label: "Student" },
  { value: "detailed", label: "Detailed" },
  { value: "practical", label: "Practical" },
  { value: "exam_prep", label: "Exam Prep" }
];

function loadLocalProfile() {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function saveLocalProfile(p) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

const AcademicContext = createContext(null);

export function AcademicProvider({ children }) {
  const { auth } = useApp();
  const [profile, setProfile] = useState(loadLocalProfile);
  const [versions, setVersions] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);

  const loadMetadata = useCallback(async () => {
    const [vRes, mRes] = await Promise.all([syllabusApi.getVersions(), syllabusApi.getMappings()]);
    if (vRes.ok && Array.isArray(vRes.data?.versions)) {
      setVersions(vRes.data.versions);
      setBackendOnline(true);
    }
    if (mRes.ok && Array.isArray(mRes.data?.mappings)) {
      setMappings(mRes.data.mappings);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    if (!auth?.isAuthenticated) return;
    let active = true;
    academicApi.getProfile().then((res) => {
      if (active && res.ok && res.data?.profile) {
        setProfile((prev) => {
          const merged = { ...prev, ...res.data.profile };
          saveLocalProfile(merged);
          return merged;
        });
      }
    });
    return () => {
      active = false;
    };
  }, [auth?.isAuthenticated]);

  const updateProfile = useCallback(
    async (patch) => {
      let resolvedVer = patch.syllabusVersionCode;
      if (patch.admissionYear && !resolvedVer) {
        const hit = mappings.find((m) => m.admissionYear === patch.admissionYear);
        const fallback = ADMISSION_BATCH_OPTIONS.find((b) => b.value === patch.admissionYear);
        resolvedVer = hit?.syllabusVersionCode || fallback?.defaultVersion || profile.syllabusVersionCode;
      }

      const next = {
        ...profile,
        ...patch,
        ...(resolvedVer ? { syllabusVersionCode: resolvedVer } : {})
      };
      setProfile(next);
      saveLocalProfile(next);

      if (auth?.isAuthenticated) {
        const res = await academicApi.updateProfile({
          ...patch,
          ...(resolvedVer ? { syllabusVersionCode: resolvedVer } : {})
        });
        if (res.ok && res.data?.profile) {
          setProfile(res.data.profile);
          saveLocalProfile(res.data.profile);
          return res.data.profile;
        }
      }
      return next;
    },
    [auth?.isAuthenticated, mappings, profile]
  );

  const activeMapping = mappings.find((m) => m.admissionYear === profile.admissionYear) || null;
  const activeVersion = versions.find((v) => v.code === profile.syllabusVersionCode) || null;
  const versionLabel = profile.syllabusVersionCode?.includes("2024-25") ? "2024-25" : "2026-27";

  return (
    <AcademicContext.Provider
      value={{
        profile,
        versions,
        mappings,
        activeMapping,
        activeVersion,
        versionLabel,
        loading,
        backendOnline,
        updateProfile,
        refreshMetadata: loadMetadata
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
}

export function useAcademic() {
  const ctx = useContext(AcademicContext);
  if (!ctx) {
    return {
      profile: DEFAULT_PROFILE,
      versions: [],
      mappings: [],
      activeMapping: null,
      activeVersion: null,
      versionLabel: "2026-27",
      loading: false,
      backendOnline: false,
      updateProfile: async (p) => p,
      refreshMetadata: async () => {}
    };
  }
  return ctx;
}

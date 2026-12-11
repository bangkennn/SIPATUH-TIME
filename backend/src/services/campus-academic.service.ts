const CAMPUS_API_BASE = (
  process.env.CAMPUS_API_BASE_URL || "https://portal.stmik-time.ac.id/rest/api"
).replace(/\/+$/, "");

const MASTER_CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit
const FETCH_TIMEOUT_MS = 10000;

interface RawTahunAjaran {
  id: number;
  tahun: number;
  semester: string;
  aktif: boolean;
  keterangan: string | null;
}

interface RawSkemaKrs {
  id: number;
  idTahunAjaran: number;
  aktif: boolean;
  keterangan: string | null;
}

interface RawSkedul {
  id: number;
  idSkemaKrs: number;
  idMataKuliah: number;
  idDosen: number;
  keterangan: string | null;
  kodeKelas: string | null;
}

interface RawKrsRow {
  id: number;
  idUser: number;
  idSkedul: number;
  tipeSkedul?: number;
}

interface SanitizedMataKuliah {
  id: number;
  kodeMatakuliah: string;
  namaMatakuliah: string;
}

interface SanitizedDosen {
  id: number;
  namaDosen: string;
}

export interface CampusSkemaKrsOption {
  id: number;
  idTahunAjaran: number;
  tahunAjaranLabel: string;
  semester: string;
  aktif: boolean;
  label: string;
}

export interface StudentKrsScheduleItem {
  skedulId: number;
  skemaKrsId: number;
  mataKuliahId: number;
  kodeMataKuliah: string;
  namaMataKuliah: string;
  dosenId: number;
  namaDosen: string;
  kelas: string;
  hari: string | null;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

let tahunAjaranCache: CacheEntry<RawTahunAjaran[]> | null = null;
let skemaKrsCache: CacheEntry<RawSkemaKrs[]> | null = null;
let mataKuliahCache: CacheEntry<Map<number, SanitizedMataKuliah>> | null = null;
let dosenCache: CacheEntry<Map<number, SanitizedDosen>> | null = null;
const skedulBySkemaCache = new Map<number, CacheEntry<RawSkedul[]>>();

async function fetchCampusJson<T>(
  path: string,
  campusToken: string
): Promise<T | null> {
  if (!campusToken) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${CAMPUS_API_BASE}${path}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${campusToken}`,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[campus-academic] Failed fetching ${path}:`, err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getTahunAjaranList(
  campusToken: string,
  forceRefresh = false
): Promise<RawTahunAjaran[]> {
  if (!forceRefresh && tahunAjaranCache && tahunAjaranCache.expiresAt > Date.now()) {
    return tahunAjaranCache.data;
  }
  const raw = await fetchCampusJson<unknown>("/tahunajaran", campusToken);
  if (!Array.isArray(raw)) return tahunAjaranCache?.data ?? [];
  const list: RawTahunAjaran[] = raw
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
    .map((x) => ({
      id: Number(x.id || 0),
      tahun: Number(x.tahun || 0),
      semester: typeof x.semester === "string" ? x.semester.trim() : "",
      aktif: Boolean(x.aktif),
      keterangan: typeof x.keterangan === "string" ? x.keterangan.trim() : null,
    }))
    .filter((x) => x.id > 0);
  tahunAjaranCache = { data: list, expiresAt: Date.now() + MASTER_CACHE_TTL_MS };
  return list;
}

async function getSkemaKrsList(
  campusToken: string,
  forceRefresh = false
): Promise<RawSkemaKrs[]> {
  if (!forceRefresh && skemaKrsCache && skemaKrsCache.expiresAt > Date.now()) {
    return skemaKrsCache.data;
  }
  const raw = await fetchCampusJson<unknown>("/skemakrs", campusToken);
  if (!Array.isArray(raw)) return skemaKrsCache?.data ?? [];
  const list: RawSkemaKrs[] = raw
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
    .map((x) => ({
      id: Number(x.id || 0),
      idTahunAjaran: Number(x.idTahunAjaran || 0),
      aktif: Boolean(x.aktif),
      keterangan: typeof x.keterangan === "string" ? x.keterangan.trim() : null,
    }))
    .filter((x) => x.id > 0);
  skemaKrsCache = { data: list, expiresAt: Date.now() + MASTER_CACHE_TTL_MS };
  return list;
}

async function getMataKuliahMap(
  campusToken: string
): Promise<Map<number, SanitizedMataKuliah>> {
  if (mataKuliahCache && mataKuliahCache.expiresAt > Date.now()) {
    return mataKuliahCache.data;
  }
  const raw = await fetchCampusJson<unknown>("/matakuliah", campusToken);
  const map = new Map<number, SanitizedMataKuliah>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const id = Number(rec.id || 0);
      if (id <= 0) continue;
      map.set(id, {
        id,
        kodeMatakuliah:
          typeof rec.kodeMatakuliah === "string"
            ? rec.kodeMatakuliah.trim()
            : `MK-${id}`,
        namaMatakuliah:
          typeof rec.namaMatakuliah === "string"
            ? rec.namaMatakuliah.trim()
            : `Mata Kuliah #${id}`,
      });
    }
    if (map.size > 0) {
      mataKuliahCache = { data: map, expiresAt: Date.now() + MASTER_CACHE_TTL_MS };
    }
  }
  return map.size > 0 ? map : mataKuliahCache?.data ?? map;
}

async function getDosenMap(
  campusToken: string
): Promise<Map<number, SanitizedDosen>> {
  if (dosenCache && dosenCache.expiresAt > Date.now()) {
    return dosenCache.data;
  }
  const raw = await fetchCampusJson<unknown>("/dosen", campusToken);
  const map = new Map<number, SanitizedDosen>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const id = Number(rec.id || 0);
      if (id <= 0) continue;
      // Sanitasi ketat: hanya ambil id & namaDosen (buang email/noTelepon/alamat pribadi)
      map.set(id, {
        id,
        namaDosen:
          typeof rec.namaDosen === "string" ? rec.namaDosen.trim() : "",
      });
    }
    if (map.size > 0) {
      dosenCache = { data: map, expiresAt: Date.now() + MASTER_CACHE_TTL_MS };
    }
  }
  return map.size > 0 ? map : dosenCache?.data ?? map;
}

async function getSkedulBySkema(
  skemaKrsId: number,
  campusToken: string
): Promise<RawSkedul[]> {
  const cached = skedulBySkemaCache.get(skemaKrsId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const raw = await fetchCampusJson<unknown>(
    `/skedul/idskemakrs/${skemaKrsId}`,
    campusToken
  );
  if (!Array.isArray(raw)) return cached?.data ?? [];
  const list: RawSkedul[] = raw
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
    .map((x) => ({
      id: Number(x.id || 0),
      idSkemaKrs: Number(x.idSkemaKrs || skemaKrsId),
      idMataKuliah: Number(x.idMataKuliah || 0),
      idDosen: Number(x.idDosen || 0),
      keterangan: typeof x.keterangan === "string" ? x.keterangan.trim() : null,
      kodeKelas: typeof x.kodeKelas === "string" ? x.kodeKelas.trim() : null,
    }))
    .filter((x) => x.id > 0);
  skedulBySkemaCache.set(skemaKrsId, {
    data: list,
    expiresAt: Date.now() + MASTER_CACHE_TTL_MS,
  });
  return list;
}

const DEV_MOCK_SKEMA_OPTIONS: CampusSkemaKrsOption[] = [
  {
    id: 14,
    idTahunAjaran: 7,
    tahunAjaranLabel: "2026/2027",
    semester: "GANJIL",
    aktif: true,
    label: "Skema #14 — 2026/2027 GANJIL (Aktif)",
  },
  {
    id: 30,
    idTahunAjaran: 22,
    tahunAjaranLabel: "2027/2028",
    semester: "GENAP",
    aktif: true,
    label: "Skema #30 — 2027/2028 GENAP (Aktif)",
  },
];

function getDevMockSchedulesForStudent(
  skemaKrsId: number
): StudentKrsScheduleItem[] {
  return [
    {
      skedulId: 9001,
      skemaKrsId,
      mataKuliahId: 191,
      kodeMataKuliah: "SI 22502",
      namaMataKuliah: "SISTEM INFORMASI MANAJEMEN (SIMULASI)",
      dosenId: 14,
      namaDosen: "Dr. Dosen Simulasi A, M.Kom",
      kelas: "SIB23",
      hari: "SENIN",
    },
    {
      skedulId: 9002,
      skemaKrsId,
      mataKuliahId: 193,
      kodeMataKuliah: "SI 22504",
      namaMataKuliah: "DATA MINING (SIMULASI)",
      dosenId: 35,
      namaDosen: "Dosen Simulasi B, M.M",
      kelas: "SIB23",
      hari: "SELASA",
    },
    {
      skedulId: 9003,
      skemaKrsId,
      mataKuliahId: 190,
      kodeMataKuliah: "SI 22501",
      namaMataKuliah: "KEAMANAN SI (SIMULASI)",
      dosenId: 13,
      namaDosen: "Dosen Simulasi C, M.T",
      kelas: "SIB23",
      hari: "RABU",
    },
  ];
}

export async function listCampusSkemaKrsOptions(
  campusToken: string,
  forceRefresh = false
): Promise<{ items: CampusSkemaKrsOption[]; source: "campus_api" | "fallback" }> {
  if (!campusToken) {
    return { items: DEV_MOCK_SKEMA_OPTIONS, source: "fallback" };
  }

  const [skemas, tahunList] = await Promise.all([
    getSkemaKrsList(campusToken, forceRefresh),
    getTahunAjaranList(campusToken, forceRefresh),
  ]);

  if (skemas.length === 0) {
    return { items: DEV_MOCK_SKEMA_OPTIONS, source: "fallback" };
  }

  const taMap = new Map(tahunList.map((t) => [t.id, t]));
  const items: CampusSkemaKrsOption[] = skemas
    .map((s) => {
      const ta = taMap.get(s.idTahunAjaran);
      const taLabel = ta?.keterangan || (ta?.tahun ? String(ta.tahun) : `TA #${s.idTahunAjaran}`);
      const semester = ta?.semester || "";
      const note = s.keterangan ? ` · ${s.keterangan}` : "";
      const statusText = s.aktif ? " (Aktif)" : " (Nonaktif)";
      return {
        id: s.id,
        idTahunAjaran: s.idTahunAjaran,
        tahunAjaranLabel: taLabel,
        semester,
        aktif: s.aktif,
        label: `Skema #${s.id} — ${taLabel}${semester ? ` ${semester}` : ""}${note}${statusText}`,
      };
    })
    .sort((a, b) => b.id - a.id);

  return { items, source: "campus_api" };
}

/**
 * Menyaring nama dosen placeholder dari portal kampus (mis. "DOSEN", "dosen", kosong, atau "-")
 * agar mata kuliah yang belum ditetapkan dosen aslinya tidak dimunculkan pada penilaian EDOM.
 */
export function isPlaceholderDosenName(
  rawName: string | null | undefined
): boolean {
  const normalized = (rawName ?? "").trim().replace(/\s+/g, " ").toUpperCase();
  return normalized === "" || normalized === "DOSEN" || normalized === "-";
}

export async function getStudentKrsSchedulesForSkema(
  nim: string,
  skemaKrsId: number,
  campusToken: string
): Promise<StudentKrsScheduleItem[]> {
  const safeNim = nim.trim();
  if (!safeNim || skemaKrsId <= 0) return [];

  // Akun simulasi lokal dev.mahasiswa saat pengembangan (tanpa memanggil API kampus)
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_SURVEY_DEV_ACCOUNTS === "true" &&
    safeNim.toLowerCase() === "dev.mahasiswa"
  ) {
    return getDevMockSchedulesForStudent(skemaKrsId).filter(
      (item) => !isPlaceholderDosenName(item.namaDosen)
    );
  }

  if (!campusToken) return [];

  const [rawKrs, skedulList, mkMap, dsnMap] = await Promise.all([
    fetchCampusJson<unknown>(
      `/krs/nim/${encodeURIComponent(safeNim)}`,
      campusToken
    ),
    getSkedulBySkema(skemaKrsId, campusToken),
    getMataKuliahMap(campusToken),
    getDosenMap(campusToken),
  ]);

  if (!Array.isArray(rawKrs) || skedulList.length === 0) {
    return [];
  }

  const krsSkedulIds = new Set<number>();
  for (const row of rawKrs as RawKrsRow[]) {
    if (row && typeof row === "object" && Number(row.idSkedul) > 0) {
      krsSkedulIds.add(Number(row.idSkedul));
    }
  }

  if (krsSkedulIds.size === 0) return [];

  return skedulList
    .filter((sk) => krsSkedulIds.has(sk.id) && sk.idDosen > 0)
    .sort((a, b) => a.id - b.id)
    .map((sk) => {
      const mk = mkMap.get(sk.idMataKuliah);
      const dsn = dsnMap.get(sk.idDosen);
      return {
        skedulId: sk.id,
        skemaKrsId: sk.idSkemaKrs,
        mataKuliahId: sk.idMataKuliah,
        kodeMataKuliah: mk?.kodeMatakuliah ?? `MK-${sk.idMataKuliah}`,
        namaMataKuliah: mk?.namaMatakuliah ?? `Mata Kuliah #${sk.idMataKuliah}`,
        dosenId: sk.idDosen,
        namaDosen: dsn !== undefined ? dsn.namaDosen : `Dosen #${sk.idDosen}`,
        kelas: sk.kodeKelas || "-",
        hari: sk.keterangan || null,
      };
    })
    .filter((item) => !isPlaceholderDosenName(item.namaDosen));
}

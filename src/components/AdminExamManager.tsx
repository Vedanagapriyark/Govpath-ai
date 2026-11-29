import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { apiRequest } from '../lib/api.ts';
import type { Examination, RegionItem } from '../types.ts';

interface AdminExamManagerProps {
  regions: RegionItem[];
  examinations: Examination[];
  onRefreshCatalog: () => Promise<void>;
}

export function AdminExamManager({
  regions,
  examinations,
  onRefreshCatalog,
}: AdminExamManagerProps) {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [slug, setSlug] = useState('');
  const [conductingAuthority, setConductingAuthority] = useState('');
  const [examCategory, setExamCategory] = useState('State Civil Services');
  const [regionCode, setRegionCode] = useState('ALL_INDIA');
  const [minQualification, setMinQualification] = useState<
    '10th' | '12th' | 'Diploma' | 'Graduate' | 'Postgraduate'
  >('Graduate');
  const [minAge, setMinAge] = useState('21');
  const [maxAge, setMaxAge] = useState('32');
  const [feeGeneral, setFeeGeneral] = useState('₹100 (indicative)');
  const [feeReserved, setFeeReserved] = useState('Exempted for SC/ST/PwBD/Women');
  const [officialWebsite, setOfficialWebsite] = useState('https://');
  const [examPattern, setExamPattern] = useState('Written Objective Exam → Document Verification');
  const [description, setDescription] = useState('');
  const [eligibilityNotes, setEligibilityNotes] = useState(
    'Verify exact notification cut-off dates and reservations on the official portal.'
  );
  const [lastVerifiedDate, setLastVerifiedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/admin/examinations', {
        method: 'POST',
        body: JSON.stringify({
          slug: slug.toLowerCase().trim(),
          name,
          shortName,
          conductingAuthority,
          examCategory,
          regionCode,
          minQualification,
          allowedStreams: [],
          minAge: Number(minAge),
          maxAge: Number(maxAge),
          ageRelaxations: { OBC: 3, SC: 5, ST: 5, PwBD: 10 },
          genderRestriction: 'Any',
          domicileRequired: regionCode !== 'ALL_INDIA',
          applicationFee: {
            general: feeGeneral,
            scStPwbdWomen: feeReserved,
            note: 'Verify latest fee on the official website before applying.',
          },
          examPattern,
          requiredDocuments: [
            'Class 10 Certificate (DOB Proof)',
            'Qualifying Degree / Marksheets',
            'Government Photo ID',
            'Category / Domicile Certificate (if applicable)',
          ],
          officialWebsite,
          notificationLink: officialWebsite,
          description,
          eligibilityNotes,
          dataSource: `Admin Verified — ${conductingAuthority}`,
          lastVerifiedDate,
        }),
      });
      await onRefreshCatalog();
      setSuccess(`Added "${name}" to the live PostgreSQL catalog.`);
      setName('');
      setShortName('');
      setSlug('');
      setDescription('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add examination.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkVerifiedToday = async (exam: Examination) => {
    setError(null);
    setSuccess(null);
    const today = new Date().toISOString().slice(0, 10);
    try {
      await apiRequest(`/api/admin/examinations/${exam.id}`, {
        method: 'PUT',
        body: JSON.stringify({ lastVerifiedDate: today }),
      });
      await onRefreshCatalog();
      setSuccess(`Updated verification date for ${exam.shortName} to ${today}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update examination.');
    }
  };

  const handleDelete = async (exam: Examination) => {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/admin/examinations/${exam.id}`, {
        method: 'DELETE',
      });
      await onRefreshCatalog();
      setSuccess(`Removed ${exam.shortName} from the catalog.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove examination.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#F4DDD0] pb-5 dark:border-[#302622]">
        <h1 className="font-display text-3xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
          Examination Catalog Administration
        </h1>
        <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
          Add verified recruitment examinations or refresh official verification dates without
          modifying code.
        </p>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Add Examination Form */}
      <form
        onSubmit={handleCreate}
        className="mt-6 rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xs dark:border-[#302622] dark:bg-[#1E1816]"
      >
        <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
          <Plus className="h-5 w-5 text-[#C85A40] dark:text-[#F08B71]" />
          <span>Add Verified Examination</span>
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Official Examination Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., NABARD Grade A Assistant Manager"
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Short Name *
            </label>
            <input
              required
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="e.g., NABARD Grade A"
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              URL Slug * (lowercase-hyphen)
            </label>
            <input
              required
              pattern="[a-z0-9-]+"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="nabard-grade-a"
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 font-mono text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Conducting Authority *
            </label>
            <input
              required
              value={conductingAuthority}
              onChange={(e) => setConductingAuthority(e.target.value)}
              placeholder="e.g., National Bank for Agriculture and Rural Development"
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Region *
            </label>
            <select
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            >
              {regions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name} ({r.regionType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Category
            </label>
            <input
              required
              value={examCategory}
              onChange={(e) => setExamCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Min Qualification
            </label>
            <select
              value={minQualification}
              onChange={(e) =>
                setMinQualification(
                  e.target.value as '10th' | '12th' | 'Diploma' | 'Graduate' | 'Postgraduate'
                )
              }
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            >
              <option value="10th">10th</option>
              <option value="12th">12th</option>
              <option value="Diploma">Diploma</option>
              <option value="Graduate">Graduate</option>
              <option value="Postgraduate">Postgraduate</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Min Age
              </label>
              <input
                type="number"
                required
                value={minAge}
                onChange={(e) => setMinAge(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Max Age
              </label>
              <input
                type="number"
                required
                value={maxAge}
                onChange={(e) => setMaxAge(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Official Website URL *
            </label>
            <input
              type="url"
              required
              value={officialWebsite}
              onChange={(e) => setOfficialWebsite(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Last Verified Date
            </label>
            <input
              type="date"
              required
              value={lastVerifiedDate}
              onChange={(e) => setLastVerifiedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Indicative Fee (General)
            </label>
            <input
              required
              value={feeGeneral}
              onChange={(e) => setFeeGeneral(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Indicative Fee (SC/ST/PwBD/Women)
            </label>
            <input
              required
              value={feeReserved}
              onChange={(e) => setFeeReserved(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Exam Pattern
            </label>
            <input
              required
              value={examPattern}
              onChange={(e) => setExamPattern(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Description *
            </label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of roles recruited and official scope."
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Eligibility Verification Notes
            </label>
            <input
              required
              value={eligibilityNotes}
              onChange={(e) => setEligibilityNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3 py-2 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#D4654A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] disabled:opacity-60 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Publish to Catalog</span>
          </button>
        </div>
      </form>

      {/* Catalog Verification Table */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-[#F4DDD0] bg-white shadow-xs dark:border-[#302622] dark:bg-[#1E1816]">
        <div className="border-b border-[#F4DDD0] px-6 py-4 dark:border-[#302622]">
          <h2 className="font-display text-lg font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            Active Examinations ({examinations.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#F4DDD0] bg-[#FEF2EA]/70 text-[#6E5E58] dark:border-[#302622] dark:bg-[#1A1513] dark:text-[#B8A7A0]">
              <tr>
                <th className="px-4 py-3 font-semibold">Exam</th>
                <th className="px-4 py-3 font-semibold">Region</th>
                <th className="px-4 py-3 font-semibold">Qualification</th>
                <th className="px-4 py-3 font-semibold">Last Verified</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4DDD0] dark:divide-[#302622]">
              {examinations.map((ex) => (
                <tr key={ex.id} className="hover:bg-[#FFF8F4] dark:hover:bg-[#241D1A]">
                  <td className="px-4 py-3 font-medium text-[#241C19] dark:text-[#FAF1EC]">
                    {ex.shortName}
                    <div className="text-[11px] font-normal text-[#6E5E58] dark:text-[#B8A7A0]">
                      {ex.conductingAuthority}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#5E4F49] dark:text-[#C2B2AB]">{ex.regionName}</td>
                  <td className="px-4 py-3 text-[#5E4F49] dark:text-[#C2B2AB]">
                    {ex.minQualification} · {ex.minAge}–{ex.maxAge}y
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#5E4F49] dark:text-[#C2B2AB]">
                    {ex.lastVerifiedDate}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleMarkVerifiedToday(ex)}
                        className="cursor-pointer rounded-lg border border-[#ECCAC0] px-2.5 py-1 font-medium text-[#241C19] transition-colors hover:bg-[#FEF2EA] dark:border-[#3D312C] dark:text-[#FAF1EC] dark:hover:bg-[#2A211D]"
                      >
                        Mark Verified Today
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(ex)}
                        aria-label={`Delete ${ex.shortName}`}
                        className="cursor-pointer rounded-lg p-1.5 text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

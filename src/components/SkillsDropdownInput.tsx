import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMON_SKILLS } from '../types.ts';

interface SkillsDropdownInputProps {
  selectedSkills: string[];
  onChange: (nextSkills: string[]) => void;
  required?: boolean;
  label?: string;
  helperText?: string;
  error?: string | null;
}

export function SkillsDropdownInput({
  selectedSkills,
  onChange,
  required = true,
  label = 'Skills',
  helperText = 'Select from all skills in the dropdown or type and add any new skill.',
  error = null,
}: SkillsDropdownInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const allAvailableSkills = useMemo(() => {
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const skill of [...COMMON_SKILLS, ...selectedSkills]) {
      const normalized = skill.trim();
      if (!normalized) continue;
      const lower = normalized.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        combined.push(normalized);
      }
    }
    return combined;
  }, [selectedSkills]);

  const filteredSkills = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allAvailableSkills;
    return allAvailableSkills.filter((skill) => skill.toLowerCase().includes(q));
  }, [allAvailableSkills, searchTerm]);

  const trimmedInput = searchTerm.trim();
  const canAddCustomSkill = useMemo(() => {
    if (trimmedInput.length < 2 || trimmedInput.length > 60) return false;
    return !allAvailableSkills.some((s) => s.toLowerCase() === trimmedInput.toLowerCase());
  }, [trimmedInput, allAvailableSkills]);

  const toggleSkill = (skill: string) => {
    const exists = selectedSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) {
      onChange(selectedSkills.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    } else {
      if (selectedSkills.length >= 30) return;
      onChange([...selectedSkills, skill]);
    }
  };

  const addCustomSkill = () => {
    const clean = trimmedInput.replace(/\s+/g, ' ');
    if (clean.length < 2 || clean.length > 60) return;
    const alreadySelected = selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase());
    if (!alreadySelected && selectedSkills.length < 30) {
      onChange([...selectedSkills, clean]);
    }
    setSearchTerm('');
    searchInputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
          {label}{' '}
          {required && (
            <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
          )}
        </label>
        <span className="font-mono text-[11px] tabular-nums text-[#6E5E58] dark:text-[#B8A7A0]">
          {selectedSkills.length} selected {required ? '(min 1 required)' : ''}
        </span>
      </div>

      {helperText && (
        <p className="mt-1 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">{helperText}</p>
      )}

      {/* Dropdown Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`mt-2 flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition-colors dark:bg-[#161211] ${
          error
            ? 'border-red-500 dark:border-red-500'
            : isOpen
              ? 'border-[#D4654A] dark:border-[#F08B71]'
              : 'border-[#ECCAC0] hover:border-[#D4654A] dark:border-[#3D312C] dark:hover:border-[#F08B71]'
        }`}
      >
        <span
          className={
            selectedSkills.length > 0
              ? 'truncate font-medium text-[#241C19] dark:text-[#FAF1EC]'
              : 'text-[#94837C] dark:text-[#86756E]'
          }
        >
          {selectedSkills.length > 0
            ? `${selectedSkills.slice(0, 3).join(', ')}${
                selectedSkills.length > 3 ? ` +${selectedSkills.length - 3} more` : ''
              }`
            : 'Choose skills from dropdown or add a new skill...'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#6E5E58] transition-transform dark:text-[#B8A7A0] ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Popover Panel */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-[#ECCAC0] bg-white shadow-lg dark:border-[#3D312C] dark:bg-[#1B1614]">
          {/* Search & Add New Skill Bar */}
          <div className="border-b border-[#F4DDD0] p-2.5 dark:border-[#302622]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E5E58] dark:text-[#B8A7A0]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (canAddCustomSkill) {
                        addCustomSkill();
                      } else if (filteredSkills.length === 1) {
                        toggleSkill(filteredSkills[0]);
                        setSearchTerm('');
                      }
                    }
                  }}
                  placeholder="Search all skills or type a new skill to add..."
                  className="w-full rounded-lg border border-[#ECCAC0] bg-white py-2 pl-8 pr-3 text-xs text-[#241C19] placeholder-[#94837C] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                />
              </div>

              {canAddCustomSkill && (
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#D4654A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {canAddCustomSkill && (
              <button
                type="button"
                onClick={addCustomSkill}
                className="mt-2 flex w-full cursor-pointer items-center gap-2 rounded-lg bg-[#FEF2EA] px-3 py-2 text-left text-xs font-medium text-[#9A3C26] transition-colors hover:bg-[#FBE4D6] dark:bg-[#2B1D18] dark:text-[#F7C9BC] dark:hover:bg-[#38251F]"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Add new skill: &ldquo;{trimmedInput}&rdquo;</span>
              </button>
            )}
          </div>

          {/* Scrollable List of All Skills */}
          <ul
            role="listbox"
            aria-multiselectable="true"
            className="max-h-60 divide-y divide-[#F8E9E0] overflow-y-auto dark:divide-[#2A221E]"
          >
            {filteredSkills.length === 0 ? (
              <li className="px-3.5 py-3 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                No predefined match found. Click &ldquo;Add&rdquo; above or press Enter to save
                &ldquo;{trimmedInput}&rdquo; as a new skill.
              </li>
            ) : (
              filteredSkills.map((skill) => {
                const isSelected = selectedSkills.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <li key={skill}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => toggleSkill(skill)}
                      className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? 'bg-[#FEF2EA] font-semibold text-[#9A3C26] dark:bg-[#2A1D18] dark:text-[#F7C9BC]'
                          : 'text-[#241C19] hover:bg-[#FFF6F0] dark:text-[#FAF1EC] dark:hover:bg-[#251E1B]'
                      }`}
                    >
                      <span>{skill}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#C85A40] dark:text-[#F08B71]" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {/* Done Bar */}
          <div className="flex items-center justify-between border-t border-[#F4DDD0] bg-[#FFF8F4] px-3 py-2 text-[11px] text-[#6E5E58] dark:border-[#302622] dark:bg-[#161211] dark:text-[#B8A7A0]">
            <span>{allAvailableSkills.length} skills available</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="cursor-pointer font-semibold text-[#C85A40] hover:underline dark:text-[#F08B71]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Selected Skills List with Remove Controls */}
      {selectedSkills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {selectedSkills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CFC0] bg-[#FEF2EA] px-2.5 py-1 text-xs font-medium text-[#7A3221] dark:border-[#4F2D23] dark:bg-[#2A1B17] dark:text-[#F7C9BC]"
            >
              <span>{skill}</span>
              <button
                type="button"
                onClick={() => toggleSkill(skill)}
                aria-label={`Remove skill ${skill}`}
                className="cursor-pointer rounded p-0.5 text-[#9A3C26] hover:bg-[#F9DED0] dark:text-[#F08B71] dark:hover:bg-[#3F2720]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}

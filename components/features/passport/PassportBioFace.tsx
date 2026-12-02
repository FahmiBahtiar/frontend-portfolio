import Image from 'next/image';
import { Dancing_Script } from 'next/font/google';
import { RefreshCw, User } from 'lucide-react';

const dancingScript = Dancing_Script({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  fallback: ['cursive'],
  weight: ['400', '600'],
});
import {
  extractIssueYear,
  formatPassportMrz,
  formatPassportSex,
  type PassportCardData,
} from '@/lib/features/passport-mrz';
import {
  IcaoChipIcon,
  PassportGuillocheBackdrop,
  PassportStampSeal,
} from './PassportSecurityBackdrop';

type PassportBioFaceProps = {
  data: PassportCardData;
  showFlipHint?: boolean;
};

export function PassportBioFace({ data, showFlipHint = true }: PassportBioFaceProps) {
  const fullName = [data.givenNames, data.surname].filter(Boolean).join(' ').trim() || 'Passport holder';
  const issueYear = extractIssueYear(data.dateOfIssue);
  const mrz = formatPassportMrz(data);
  const docType = data.type ? data.type.split(' ')[0].toUpperCase() : 'P';

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden bg-[#FAFDFD] flex flex-col justify-between antialiased">
      <PassportGuillocheBackdrop variant="bio" />

      {/* 1. Top Passport Security Header Band */}
      <div className="relative z-10 bg-[#E2F4F3]/75 border-b border-[#0c282d]/15 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[#0e7490] text-[9px] font-mono tracking-[0.18em] uppercase">
            Passport · Paspor
          </p>
          <h3 className="text-[#0c282d] text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase truncate">
            {data.serviceName || 'PORTFOLIO PASSPORT'}
          </h3>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline text-[#476f77] text-[10px] font-mono tracking-wider uppercase">
            {data.serviceType}
          </span>
          <IcaoChipIcon className="w-6 h-4" tone="light" />
        </div>
      </div>

      {/* 2. Main Biographical Body */}
      <div className="relative z-10 flex-1 px-4 sm:px-5 py-3 flex flex-col justify-between gap-2">
        {/* Photo & Primary Identity Block */}
        <div className="flex flex-row gap-3.5 sm:gap-4 items-start">
          <div className="relative shrink-0 w-24 sm:w-[116px] aspect-[5/7] rounded-sm border border-[#0c282d]/20 bg-[#E2F4F3]/40 overflow-hidden">
            {data.avatarUrl ? (
              <Image
                src={data.avatarUrl}
                alt={`Passport portrait of ${fullName}`}
                fill
                sizes="(max-width: 640px) 96px, 116px"
                className="object-cover object-top"
                loading="eager"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User className="w-8 h-8 text-[#476f77]" strokeWidth={1.5} aria-hidden="true" />
              </div>
            )}
          </div>

          <dl className="flex-1 flex flex-col justify-between min-w-0 gap-1.5">
            <div className="grid grid-cols-2 sm:grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2 sm:gap-x-2.5 gap-y-1 items-end">
              <div>
                <dt className="text-[#476f77] text-[8px] sm:text-[8.5px] font-mono uppercase tracking-wider whitespace-nowrap">
                  Type / Jenis
                </dt>
                <dd className="text-[#0c282d] text-xs sm:text-sm font-semibold tracking-wide">
                  {docType}
                </dd>
              </div>
              <div>
                <dt className="text-[#476f77] text-[8px] sm:text-[8.5px] font-mono uppercase tracking-wider whitespace-nowrap">
                  Code / Kode
                </dt>
                <dd className="text-[#0c282d] text-xs sm:text-sm font-semibold tracking-wide">
                  {data.countryCode || '—'}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1 min-w-0">
                <dt className="text-[#476f77] text-[8px] sm:text-[8.5px] font-mono uppercase tracking-wider leading-tight">
                  Passport no.
                </dt>
                <dd className="text-[#0e7490] font-mono tabular-nums text-xs sm:text-[13px] font-semibold whitespace-nowrap">
                  {data.passportNo || '—'}
                </dd>
              </div>
            </div>

            <div>
              <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
                Surname / Nama keluarga
              </dt>
              <dd className="text-[#0c282d] text-xs sm:text-sm font-semibold tracking-wide uppercase truncate">
                {data.surname || '—'}
              </dd>
            </div>

            <div>
              <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
                Given names / Nama depan
              </dt>
              <dd className="text-[#0c282d] text-xs sm:text-sm font-semibold tracking-wide uppercase truncate">
                {data.givenNames || '—'}
              </dd>
            </div>

            <div>
              <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
                Nationality / Kewarganegaraan
              </dt>
              <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium uppercase tracking-wide truncate">
                {data.nationality || '—'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Biographical & Issuance Grid */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#0c282d]/12 pt-2.5">
          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Date of birth / Tgl. lahir
            </dt>
            <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium tabular-nums mt-0.5">
              {data.dateOfBirth || '—'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Sex / Kelamin
            </dt>
            <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium mt-0.5">
              {formatPassportSex(data.sex)}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Place of birth / Tempat lahir
            </dt>
            <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium leading-tight mt-0.5">
              {data.placeOfBirth || '—'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Class / Golongan
            </dt>
            <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium uppercase truncate mt-0.5">
              {data.passportLabel || data.type || '—'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Date of issue / Tgl. keluar
            </dt>
            <dd className="text-[#0c282d] text-xs sm:text-[13px] font-medium tabular-nums mt-0.5">
              {data.dateOfIssue || '—'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider">
              Date of expiry / Berlaku s/d
            </dt>
            <dd className="text-[#0e7490] text-xs sm:text-[13px] font-semibold tabular-nums mt-0.5">
              {data.dateOfExpiry || '—'}
            </dd>
          </div>
        </dl>

        {/* Holder Signature & Official Stamp */}
        <div className="border-t border-[#0c282d]/12 pt-2 flex items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[#476f77] text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider mb-0.5">
              Holder&apos;s signature / Tanda tangan pemegang
            </p>
            <div className="border-b border-[#0c282d]/20 pb-1 pt-0.5 flex items-end overflow-visible">
              <p
                className={`${dancingScript.className} text-[#0c282d] font-medium leading-[1.35] whitespace-nowrap overflow-visible`}
                style={{
                  fontSize: 'clamp(1.35rem, 3.2vw, 1.85rem)',
                }}
              >
                {(data.givenNames || '').toLowerCase()}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            {showFlipHint && (
              <span
                className="text-[10px] font-mono text-[#0e7490] flex items-center gap-1"
                aria-hidden="true"
              >
                <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                <span>Flip</span>
              </span>
            )}
            <PassportStampSeal
              countryCode={data.countryCode}
              year={issueYear}
              className="-rotate-6"
            />
          </div>
        </div>
      </div>

      {/* 3. Edge-to-Edge Machine Readable Zone (ICAO 9303 TD3 style, decorative for AT) */}
      <div
        className="relative z-10 bg-white border-t border-[#0c282d]/15 px-3 sm:px-4 py-2 font-mono text-[7.5px] sm:text-[10.5px] tracking-[0.03em] sm:tracking-[0.11em] text-[#0c282d]/85 leading-[1.4] text-center select-none overflow-hidden shrink-0"
        aria-hidden="true"
      >
        <div className="truncate">{mrz.line1}</div>
        <div className="truncate">{mrz.line2}</div>
      </div>
    </div>
  );
}

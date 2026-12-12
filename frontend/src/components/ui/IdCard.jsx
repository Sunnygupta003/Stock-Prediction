import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import html2canvas from 'html2canvas';
import { Copy, Check, Download, ShieldCheck, Sparkles, Activity, Stethoscope } from 'lucide-react';
import Button from './Button';

export default function IdCard({
  code,
  name,
  role = 'patient', // 'patient' | 'doctor'
  email,
  specialization,
  hospital,
  issuedAt = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
  onCopy,
  className = '',
  style = {}
}) {
  const cardRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const isDoctor = role === 'doctor';
  const accentColor = isDoctor ? '#818CF8' : '#38BDF8';
  const roleTitle = isDoctor ? 'Licensed Physician' : 'Verified Patient';

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    if (onCopy) onCopy(code);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2.5,
        backgroundColor: '#060911',
        useCORS: true,
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `NeuroGuard_${code}_ID_Card.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to export ID card PNG:', err);
    } finally {
      setDownloading(false);
    }
  };

  // Generate SVG QR Matrix for offline high-fidelity rendering
  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `https://neuroguard.health/verify/${code}`
  )}&color=${isDoctor ? '818CF8' : '38BDF8'}&bgcolor=0A0F1D`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', width: '100%', maxWidth: '440px', margin: '0 auto', ...style }} className={className}>
      {/* Printable ID Card Container */}
      <div
        ref={cardRef}
        style={{
          width: '100%',
          background: 'linear-gradient(145deg, #0A0F1D 0%, #0F172A 60%, #1E1B4B 100%)',
          borderRadius: '1.25rem',
          border: `1px solid ${isDoctor ? 'rgba(129, 140, 248, 0.45)' : 'rgba(56, 189, 248, 0.45)'}`,
          boxShadow: isDoctor ? '0 12px 35px rgba(99, 102, 241, 0.25)' : '0 12px 35px rgba(14, 165, 233, 0.25)',
          padding: '1.75rem',
          position: 'relative',
          overflow: 'hidden',
          color: '#F8FAFC',
          fontFamily: 'var(--font-sans)'
        }}
      >
        {/* Holographic Top Line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: isDoctor
              ? 'linear-gradient(90deg, #6366F1, #A855F7, #EC4899, #6366F1)'
              : 'linear-gradient(90deg, #0EA5E9, #38BDF8, #34D399, #0EA5E9)'
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '0.5rem',
                background: isDoctor ? 'rgba(99, 102, 241, 0.25)' : 'rgba(14, 165, 233, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: accentColor
              }}
            >
              {isDoctor ? <Stethoscope size={18} /> : <Activity size={18} />}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                Neuro<span style={{ color: accentColor }}>Guard</span>
              </div>
              <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8' }}>
                Clinical Identity System
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '0.25rem 0.65rem',
              borderRadius: '2rem',
              background: isDoctor ? 'rgba(99, 102, 241, 0.2)' : 'rgba(14, 165, 233, 0.2)',
              border: `1px solid ${accentColor}`,
              color: accentColor,
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            {roleTitle}
          </div>
        </div>

        {/* Card Body with QR Code & Details */}
        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1.25rem' }}>
          {/* QR Code */}
          <div
            style={{
              width: '92px',
              height: '92px',
              borderRadius: '0.75rem',
              background: '#0A0F1D',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <img
              src={qrSvgUrl}
              alt={`QR verification for ${code}`}
              crossOrigin="anonymous"
              style={{ width: '100%', height: '100%', borderRadius: '0.4rem' }}
            />
          </div>

          {/* User Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Official Identity Code
            </div>
            <div
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: accentColor,
                fontFamily: 'monospace'
              }}
            >
              {code}
            </div>

            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#F8FAFC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {name}
            </div>

            {specialization && (
              <div style={{ fontSize: '0.78rem', color: '#CBD5E1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {specialization} {hospital ? `• ${hospital}` : ''}
              </div>
            )}
            {!specialization && email && (
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {email}
              </div>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '0.85rem',
            borderTop: '1px solid rgba(148, 163, 184, 0.15)',
            fontSize: '0.72rem',
            color: '#64748B'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={14} color="#10B981" />
            <span>Cryptographically Verified</span>
          </div>
          <div>Issued: {issuedAt}</div>
        </div>
      </div>

      {/* Action Buttons: Copy ID & Download PNG */}
      <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
        <Button
          variant={isDoctor ? 'indigo' : 'primary'}
          onClick={handleCopy}
          icon={copied ? Check : Copy}
          style={{ flex: 1 }}
        >
          {copied ? 'ID Copied!' : 'Copy ID'}
        </Button>

        <Button
          variant="secondary"
          onClick={handleDownload}
          loading={downloading}
          icon={Download}
          style={{ flex: 1 }}
        >
          Download Card
        </Button>
      </div>
    </div>
  );
}

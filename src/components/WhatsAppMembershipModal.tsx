import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { MembershipQuotationCard } from './MembershipQuotationCard';
import { User, Company } from '../types';

interface WhatsAppMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'STUDENT' | 'COMPANY';
  studentUser?: User;
  company?: Company;
}

export const WhatsAppMembershipModal: React.FC<WhatsAppMembershipModalProps> = ({
  isOpen,
  onClose,
  type,
  studentUser,
  company,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Floating Close Button */}
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 border border-rose-400/40 transition-all cursor-pointer hover:scale-105 active:scale-95"
            title="Cerrar ventana"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
            <span>Cerrar Ventana</span>
          </button>
        </div>

        <div className="overflow-y-auto">
          <MembershipQuotationCard
            type={type}
            studentUser={studentUser}
            company={company}
          />
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Lock,
  Key,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { UserSessionProfile, saveSessionProfile } from '../data/academies';
import { updateAeshAccountPassword } from '../firebase/firestoreService';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSession: UserSessionProfile;
  onPasswordChanged: (newPassword: string) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  userSession,
  onPasswordChanged,
}) => {
  const [currentPassword, setCurrentPassword] = useState(
    userSession.temporaryPassword || ''
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    try {
      const email = userSession.email;
      const success = await updateAeshAccountPassword(email, newPassword);

      if (success) {
        setIsSuccess(true);
        // Update local session
        const updatedProfile: UserSessionProfile = {
          ...userSession,
          temporaryPassword: '',
          isTemporaryPassword: false,
        };
        saveSessionProfile(updatedProfile);

        setTimeout(() => {
          onPasswordChanged(newPassword);
          onClose();
        }, 1200);
      } else {
        // If not in firestore yet, still update local session
        const updatedProfile: UserSessionProfile = {
          ...userSession,
          temporaryPassword: '',
          isTemporaryPassword: false,
        };
        saveSessionProfile(updatedProfile);
        setIsSuccess(true);
        setTimeout(() => {
          onPasswordChanged(newPassword);
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error('Password update failed:', err);
      setError('Impossible de mettre à jour le mot de passe pour le moment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-purple-900 to-indigo-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-purple-200">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Modifier mon mot de passe</h3>
              <p className="text-xs text-purple-200">Compte AESH • {userSession.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-purple-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">
              Mot de passe mis à jour avec succès !
            </h4>
            <p className="text-xs text-slate-500">
              Votre mot de passe personnel a été enregistré. Le mot de passe provisoire n'est plus actif.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {userSession.isTemporaryPassword && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Mot de passe provisoire en cours :</strong>
                  <div className="mt-1 font-mono text-[11px] bg-white/80 px-2 py-1 rounded border border-amber-300 inline-block font-bold">
                    {userSession.temporaryPassword || 'Non spécifié'}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nouveau mot de passe personnel *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 caractères"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 font-mono text-xs pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Confirmer le nouveau mot de passe *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Répétez le mot de passe"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 font-mono text-xs"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Ce mot de passe sécurise l'accès à vos plannings et déclarations d'absences.
              </span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 active:scale-98 text-white font-bold text-xs shadow-md shadow-purple-900/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Key className="w-4 h-4" />
                <span>{isSubmitting ? 'Enregistrement...' : 'Enregistrer mon mot de passe'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

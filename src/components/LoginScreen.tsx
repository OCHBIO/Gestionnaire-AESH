import React, { useState } from 'react';
import {
  UserCheck,
  Shield,
  Building2,
  Mail,
  Lock,
  ArrowRight,
  School,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Send,
  AlertCircle,
  Eye,
  EyeOff,
  Users2,
  Key,
} from 'lucide-react';
import { ACADEMIES, saveSessionProfile, UserSessionProfile, formatAcademicEmail, AeshAccount } from '../data/academies';
import { Aesh } from '../types';
import { saveAeshAccount, saveAesh, verifyAeshCredentials } from '../firebase/firestoreService';

interface LoginScreenProps {
  onLoginSuccess: (profile: UserSessionProfile) => void;
  onExploreDemo?: () => void;
  aeshList?: Aesh[];
}

function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const specialChars = '!@#$%&*';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const spec = specialChars.charAt(Math.floor(Math.random() * specialChars.length));
  return `Aesh2026-${rand}${spec}`;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onExploreDemo,
  aeshList = [],
}) => {
  // Mode: 'connexion' | 'inscription_aesh' | 'config_pial'
  const [activeMode, setActiveMode] = useState<'connexion' | 'inscription_aesh' | 'config_pial'>('connexion');

  // Common State
  const [selectedAcademyId, setSelectedAcademyId] = useState('lyon');
  const [selectedPial, setSelectedPial] = useState(
    ACADEMIES.find((a) => a.id === 'lyon')?.defaultPials[0] || 'PIAL Lyon Gerland - Métropole'
  );
  const selectedAcademy = ACADEMIES.find((a) => a.id === selectedAcademyId) || ACADEMIES[0];

  // Connexion Mode State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('••••••••••••');
  const [loginRole, setLoginRole] = useState<UserSessionProfile['role']>('coordonnateur');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Inscription AESH Mode State
  const [selectedExistingAeshId, setSelectedExistingAeshId] = useState<string>('new');
  const [aeshFirstName, setAeshFirstName] = useState('');
  const [aeshLastName, setAeshLastName] = useState('');
  const [aeshEmail, setAeshEmail] = useState('');
  const [aeshTempPassword, setAeshTempPassword] = useState<string>(generateTemporaryPassword());
  const [showPassword, setShowPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  // Coordonnateur PIAL Config Mode State
  const [coordFullName, setCoordFullName] = useState('Omar Chafai');
  const [coordEmail, setCoordEmail] = useState('Omar.Chafai@ac-lyon.fr');

  // Credentials Modal State (shown after AESH registration)
  const [registeredCredentials, setRegisteredCredentials] = useState<{
    account: AeshAccount;
    profile: UserSessionProfile;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [mailSentToast, setMailSentToast] = useState(false);
  const [copiedMailBody, setCopiedMailBody] = useState(false);

  // Academy selection handler
  const handleAcademyChange = (academyId: string) => {
    setSelectedAcademyId(academyId);
    const acad = ACADEMIES.find((a) => a.id === academyId);
    if (acad && acad.defaultPials.length > 0) {
      setSelectedPial(acad.defaultPials[0]);
    }
  };

  // When selecting an existing AESH from the list
  const handleSelectExistingAesh = (aeshId: string) => {
    setSelectedExistingAeshId(aeshId);
    if (aeshId === 'new') {
      setAeshFirstName('');
      setAeshLastName('');
      setAeshEmail('');
    } else {
      const found = aeshList.find((a) => a.id === aeshId);
      if (found) {
        setAeshFirstName(found.firstName);
        setAeshLastName(found.lastName);
        const autoEmail = found.email || formatAcademicEmail(found.firstName, found.lastName, selectedAcademy.domain);
        setAeshEmail(autoEmail);
      }
    }
  };

  // Submit Connexion
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const cleanEmail = loginEmail.trim() || `utilisateur@${selectedAcademy.domain}`;

    // If an AESH connects, verify credentials or find matching AESH
    let linkedAeshId: string | undefined;
    let userName = 'Utilisateur PIAL';
    let isTemp = false;

    if (loginRole === 'aesh') {
      setIsLoggingIn(true);
      try {
        const verifyResult = await verifyAeshCredentials(cleanEmail, loginPassword);

        if (!verifyResult.success) {
          // If no specific account found, check if this email/name exists in default aeshList
          const matchingAesh = aeshList.find(
            (a) =>
              a.email?.toLowerCase() === cleanEmail.toLowerCase() ||
              cleanEmail.toLowerCase().includes(a.lastName.toLowerCase())
          );

          if (!matchingAesh) {
            setLoginError(
              verifyResult.message ||
                'Identifiants non reconnus. Veuillez vous inscrire dans l’onglet "Inscription AESH" pour obtenir vos identifiants.'
            );
            setIsLoggingIn(false);
            return;
          }

          // If in aeshList but no account yet, offer quick account initialization or error
          if (loginPassword !== '••••••••••••' && !loginPassword.toLowerCase().includes('aesh')) {
            setLoginError(
              'Compte non encore activé pour cet email. Veuillez passer par l’onglet "Inscription AESH" ci-dessus pour recevoir votre mot de passe provisoire.'
            );
            setIsLoggingIn(false);
            return;
          }

          linkedAeshId = matchingAesh.id;
          userName = `${matchingAesh.firstName} ${matchingAesh.lastName}`;
          isTemp = true;
        } else if (verifyResult.account) {
          linkedAeshId = verifyResult.account.aeshId;
          userName = verifyResult.account.fullName;
          isTemp = !verifyResult.account.passwordChanged;
        }
      } catch (err) {
        console.error('Login verification error:', err);
      } finally {
        setIsLoggingIn(false);
      }
    } else {
      userName = coordFullName || 'Coordonnateur PIAL';
    }

    const profile: UserSessionProfile = {
      name: userName,
      email: cleanEmail,
      role: loginRole,
      aeshId: linkedAeshId,
      temporaryPassword: isTemp ? (loginPassword !== '••••••••••••' ? loginPassword : 'Mot de passe provisoire') : undefined,
      isTemporaryPassword: isTemp,
      academyId: selectedAcademy.id,
      academyName: selectedAcademy.name,
      academyDomain: selectedAcademy.domain,
      pialName: selectedPial,
    };

    saveSessionProfile(profile);
    onLoginSuccess(profile);
  };

  // Submit Inscription AESH
  const handleRegisterAeshSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = aeshFirstName.trim();
    const lName = aeshLastName.trim();
    if (!fName || !lName) return;

    setIsRegistering(true);
    const email = aeshEmail.trim() || formatAcademicEmail(fName, lName, selectedAcademy.domain);
    const linkedAeshId = selectedExistingAeshId !== 'new' ? selectedExistingAeshId : `aesh_${Date.now()}`;

    // If new AESH identity created, save in Firestore AESH members collection too!
    if (selectedExistingAeshId === 'new') {
      try {
        await saveAesh({
          id: linkedAeshId,
          firstName: fName,
          lastName: lName,
          email,
          phone: '',
          contractHours: 24,
          status: 'actif',
          establishmentIds: [],
          pialName: selectedPial,
          academyId: selectedAcademy.id,
          notes: 'Inscrit(e) via portail sécurisé AESH',
        });
      } catch (err) {
        console.warn('Could not save new aesh member doc:', err);
      }
    }

    const account: AeshAccount = {
      id: `acc_${Date.now()}`,
      aeshId: linkedAeshId,
      fullName: `${fName} ${lName}`,
      email,
      temporaryPassword: aeshTempPassword,
      passwordChanged: false,
      createdAt: new Date().toISOString(),
      pialName: selectedPial,
      academyName: selectedAcademy.name,
    };

    // Save account to Firestore
    await saveAeshAccount(account);
    setIsRegistering(false);

    const profile: UserSessionProfile = {
      name: `${fName} ${lName}`,
      email,
      role: 'aesh',
      aeshId: linkedAeshId,
      temporaryPassword: aeshTempPassword,
      isTemporaryPassword: true,
      academyId: selectedAcademy.id,
      academyName: selectedAcademy.name,
      academyDomain: selectedAcademy.domain,
      pialName: selectedPial,
    };

    // Open Credentials Modal Popup immediately
    setRegisteredCredentials({ account, profile });
  };

  // Submit Coordonnateur PIAL
  const handleCoordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profile: UserSessionProfile = {
      name: coordFullName.trim() || 'Coordonnateur PIAL',
      email: coordEmail.trim() || `coordination@${selectedAcademy.domain}`,
      role: 'coordonnateur',
      academyId: selectedAcademy.id,
      academyName: selectedAcademy.name,
      academyDomain: selectedAcademy.domain,
      pialName: selectedPial,
    };
    saveSessionProfile(profile);
    onLoginSuccess(profile);
  };

  // Copy credentials
  const handleCopyCredentials = () => {
    if (!registeredCredentials) return;
    const text = `Identifiants de connexion AESH Manager:\nEmail : ${registeredCredentials.account.email}\nMot de passe provisoire : ${registeredCredentials.account.temporaryPassword}\nPôle : ${registeredCredentials.account.pialName}\nAcadémie : ${registeredCredentials.account.academyName}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Send credentials by Email (mailto protocol)
  const handleSendMail = () => {
    if (!registeredCredentials) return;
    const { account } = registeredCredentials;
    const subject = encodeURIComponent(`[PIAL AESH Manager] Vos identifiants de connexion - ${account.fullName}`);
    const body = encodeURIComponent(
      `Bonjour ${account.fullName},\n\n` +
      `Votre compte personnel d'accompagnant(e) AESH a été créé avec succès sur le portail AESH Manager du PIAL.\n\n` +
      `Voici vos identifiants pour vous connecter :\n` +
      `• Identifiant / Email : ${account.email}\n` +
      `• Mot de passe provisoire : ${account.temporaryPassword}\n` +
      `• Pôle PIAL : ${account.pialName}\n\n` +
      `Consignes importantes :\n` +
      `- Ce mot de passe est provisoire. Il vous sera demandé de le modifier lors de votre première session.\n` +
      `- Une fois connecté(e), vous pourrez intervenir sur vos créneaux, modifier vos salles, déclarer vos absences et consulter le planning des collègues en lecture seule.\n\n` +
      `Lien d'accès au portail :\n` +
      `${typeof window !== 'undefined' ? window.location.origin : ''}\n\n` +
      `Bien cordialement,\n` +
      `La Coordination PIAL`
    );

    window.location.href = `mailto:${account.email}?subject=${subject}&body=${body}`;
    setMailSentToast(true);
    setTimeout(() => setMailSentToast(false), 5000);
  };

  // Connect user after modal review
  const handleConfirmLoginFromModal = () => {
    if (!registeredCredentials) return;
    saveSessionProfile(registeredCredentials.profile);
    onLoginSuccess(registeredCredentials.profile);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
      {/* Background Glow effects */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-xl z-10">
        {/* App Title Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white shadow-xl shadow-emerald-900/40 ring-4 ring-emerald-500/20 mb-3">
            <UserCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            <span>AESH Manager</span>
            <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Éducation Nationale
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Portail sécurisé des emplois du temps AESH, suivi des élèves & coordination PIAL
          </p>
        </div>

        {/* Card Form */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-xl">
          {/* Tab Selector: Connexion vs Inscription AESH vs Coordonnateur */}
          <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800/80 mb-6">
            <button
              type="button"
              onClick={() => setActiveMode('connexion')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-center ${
                activeMode === 'connexion'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('inscription_aesh')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                activeMode === 'inscription_aesh'
                  ? 'bg-purple-700 text-white shadow-md'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>Inscription AESH</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('config_pial')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-center ${
                activeMode === 'config_pial'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Espace PIAL
            </button>
          </div>

          {/* MODE 1 : CONNEXION */}
          {activeMode === 'connexion' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Mode indicator */}
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Identifiez-vous pour accéder à votre espace dédié.</span>
              </div>

              {/* Login Error Notification */}
              {loginError && (
                <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/60 text-xs text-rose-200 space-y-2 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">{loginError}</div>
                  </div>
                  {loginRole === 'aesh' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMode('inscription_aesh');
                        setLoginError(null);
                      }}
                      className="text-xs font-bold text-purple-300 hover:text-white underline inline-flex items-center gap-1 cursor-pointer pt-0.5"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>Créer mon compte dans « Inscription AESH »</span>
                    </button>
                  )}
                </div>
              )}

              {/* Rôle */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Vous êtes :
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLoginRole('aesh')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      loginRole === 'aesh'
                        ? 'bg-purple-900/60 border-purple-500 text-purple-200 ring-2 ring-purple-500/20 shadow-xs'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Users2 className="w-4 h-4 text-purple-400" />
                    <span>Personnel AESH</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoginRole('coordonnateur')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      loginRole === 'coordonnateur'
                        ? 'bg-emerald-900/60 border-emerald-500 text-emerald-200 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span>Coordonnateur PIAL</span>
                  </button>
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Identifiant / Adresse email académique
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={loginRole === 'aesh' ? "Prenom.Nom@ac-lyon.fr" : "Coordination.Pial@ac-lyon.fr"}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                  <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Mot de passe */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Mot de passe (ou mot de passe provisoire)</span>
                  <button
                    type="button"
                    onClick={() => setActiveMode('inscription_aesh')}
                    className="text-[11px] text-purple-400 hover:text-purple-300 cursor-pointer"
                  >
                    Obtenir mes identifiants AESH
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Académie & PIAL */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Académie</label>
                  <select
                    value={selectedAcademyId}
                    onChange={(e) => handleAcademyChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white outline-none text-xs"
                  >
                    {ACADEMIES.map((acad) => (
                      <option key={acad.id} value={acad.id} className="bg-slate-900">
                        {acad.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">PIAL</label>
                  <select
                    value={selectedPial}
                    onChange={(e) => setSelectedPial(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white outline-none text-xs truncate"
                  >
                    {selectedAcademy.defaultPials.map((pial) => (
                      <option key={pial} value={pial} className="bg-slate-900">
                        {pial}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loginRole === 'aesh' && (
                <div className="p-3 rounded-2xl bg-purple-950/40 border border-purple-800/60 text-xs text-purple-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed">
                    <strong>Espace AESH :</strong> Vous accédez directement à votre planning personnel avec droit d'intervention sur vos créneaux et déclaration de vos absences (consultation seule des autres plannings).
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                <span>Accéder à mon Espace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* MODE 2 : INSCRIPTION AESH AVEC POP-UP D'IDENTIFIANTS */}
          {activeMode === 'inscription_aesh' && (
            <form onSubmit={handleRegisterAeshSubmit} className="space-y-4">
              <div className="p-3 rounded-2xl bg-purple-950/50 border border-purple-800/80 text-xs text-purple-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-purple-300">
                  <Key className="w-4 h-4 text-purple-400" />
                  <span>Inscription du personnel AESH</span>
                </div>
                <p className="text-[11px] text-purple-300/90 leading-relaxed">
                  Créez votre compte pour gérer vos créneaux et vos absences. Un mot de passe provisoire vous sera immédiatement communiqué et pourra vous être envoyé par email.
                </p>
              </div>

              {/* Sélection AESH existante ou nouvelle */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Sélectionnez votre profil dans le PIAL *
                </label>
                <select
                  value={selectedExistingAeshId}
                  onChange={(e) => handleSelectExistingAesh(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-purple-500 font-medium"
                >
                  <option value="new" className="bg-slate-900 text-purple-300">
                    + Nouvelle AESH (Saisir mon nom et prénom)
                  </option>
                  {aeshList.map((a) => (
                    <option key={a.id} value={a.id} className="bg-slate-900 text-white">
                      Mme/M. {a.firstName} {a.lastName} ({a.contractHours}h • {a.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Prénom & Nom */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={aeshFirstName}
                    onChange={(e) => {
                      setAeshFirstName(e.target.value);
                      setAeshEmail(formatAcademicEmail(e.target.value, aeshLastName, selectedAcademy.domain));
                    }}
                    placeholder="Ex: Fatima"
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={aeshLastName}
                    onChange={(e) => {
                      setAeshLastName(e.target.value);
                      setAeshEmail(formatAcademicEmail(aeshFirstName, e.target.value, selectedAcademy.domain));
                    }}
                    placeholder="Ex: BENBRAHIM"
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Email de réception */}
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Adresse email (pour la réception des identifiants) *</span>
                  <span className="text-[10px] text-purple-400">Académique ou personnelle</span>
                </label>
                <input
                  type="email"
                  required
                  value={aeshEmail}
                  onChange={(e) => setAeshEmail(e.target.value)}
                  placeholder={`prenom.nom@${selectedAcademy.domain}`}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-purple-300 font-mono outline-none focus:border-purple-500"
                />
              </div>

              {/* Mot de passe provisoire généré automatiquement */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span className="flex items-center gap-1 text-purple-300">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Mot de passe provisoire généré</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAeshTempPassword(generateTemporaryPassword())}
                    className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer"
                    title="Générer un autre mot de passe aléatoire"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Régénérer</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={aeshTempPassword}
                    className="flex-1 text-xs bg-slate-950 border border-purple-500/40 rounded-xl px-3.5 py-2.5 text-purple-200 font-mono font-bold tracking-wider outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Ce mot de passe provisoire sera à modifier lors de votre première connexion.
                </p>
              </div>

              {/* Bouton d'inscription */}
              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                <Key className="w-4 h-4" />
                <span>Créer mon Compte AESH & Obtenir mes Identifiants</span>
              </button>
            </form>
          )}

          {/* MODE 3 : CONFIGURATION COORDONNATEUR PIAL */}
          {activeMode === 'config_pial' && (
            <form onSubmit={handleCoordSubmit} className="space-y-4">
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-emerald-400 block mb-0.5">Espace Pilotage & Coordination</span>
                Accès complet aux emplois du temps de tous les établissements, gestion des contrats AESH, notifications MDPH et réinitialisation de rentrée scolaire.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nom du Coordonnateur / Pilote
                </label>
                <input
                  type="text"
                  required
                  value={coordFullName}
                  onChange={(e) => setCoordFullName(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Email de coordination
                </label>
                <input
                  type="email"
                  required
                  value={coordEmail}
                  onChange={(e) => setCoordEmail(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-emerald-300 font-mono outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Accéder au Pilotage PIAL</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Demo Button */}
          {onExploreDemo && (
            <div className="mt-6 pt-4 border-t border-slate-800/80 text-center">
              <button
                type="button"
                onClick={onExploreDemo}
                className="text-xs text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Explorer avec les données de démonstration du PIAL</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* POP-UP MODAL D'IDENTIFIANTS AESH (AVEC BOUTON RECEVOIR PAR MAIL) */}
      {registeredCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-purple-500/50 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 text-purple-300 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-purple-400" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Compte AESH créé avec succès !
                </h3>
                <p className="text-xs text-purple-300">
                  Vos identifiants de connexion au portail PIAL
                </p>
              </div>
            </div>

            {/* Notification toast if mail clicked */}
            {mailSentToast && (
              <div className="p-3.5 rounded-2xl bg-emerald-950/80 border border-emerald-500/70 text-emerald-200 text-xs space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold">
                      Courriel préparé pour <strong>{registeredCredentials.account.email}</strong> !
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const portalUrl = typeof window !== 'undefined' ? window.location.origin : '';
                      const fullBody = `Bonjour ${registeredCredentials.account.fullName},\n\nVos identifiants AESH Manager PIAL :\n• Identifiant : ${registeredCredentials.account.email}\n• Mot de passe provisoire : ${registeredCredentials.account.temporaryPassword}\n• Pôle PIAL : ${registeredCredentials.account.pialName}\n\nAccès au portail : ${portalUrl}`;
                      navigator.clipboard.writeText(fullBody);
                      setCopiedMailBody(true);
                      setTimeout(() => setCopiedMailBody(false), 3000);
                    }}
                    className="text-[11px] px-2 py-1 rounded bg-emerald-800 hover:bg-emerald-700 text-white font-medium cursor-pointer"
                  >
                    {copiedMailBody ? 'Texte copié !' : 'Copier le texte du message'}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-300/90 leading-relaxed">
                  Votre client de messagerie a été ouvert avec le message prérempli. Vous pouvez également copier le texte ci-dessus pour le coller dans votre webmail académique (Webmail Lyon, Paris, etc.).
                </p>
              </div>
            )}

            {/* Identifiants Card */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800">
                <span>Pôle de rattachement :</span>
                <span className="text-slate-200 font-sans font-medium">{registeredCredentials.account.pialName}</span>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-0.5">Identifiant / Adresse email :</div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-purple-300 font-bold select-all">
                  {registeredCredentials.account.email}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-0.5">Mot de passe provisoire :</div>
                <div className="p-2.5 rounded-xl bg-purple-950/60 border border-purple-700/60 text-white font-extrabold tracking-wider select-all flex items-center justify-between">
                  <span>{registeredCredentials.account.temporaryPassword}</span>
                  <span className="text-[10px] font-sans font-normal text-purple-300 px-2 py-0.5 rounded-full bg-purple-800/40">
                    Provisoire
                  </span>
                </div>
              </div>

              <div className="pt-2 text-[11px] font-sans text-amber-300/90 flex items-start gap-1.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Important :</strong> Ce mot de passe provisoire vous permet d'accéder immédiatement à votre planning. Vous pourrez le modifier lors de votre première session.
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2.5 pt-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSendMail}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-950/40 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Recevoir par mail</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copié !' : 'Copier les identifiants'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmLoginFromModal}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Accéder à mon Planning Personnel AESH</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  initializeApp 
} from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  signOut,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import {
  getStorage, 
  ref, 
  uploadBytesResumable, 
  getDownloadURL 
} from 'firebase/storage';
import { 
  Loader2, 
  User, 
  FileText, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Filter, 
  Home, 
  LogOut, 
  BookOpen, 
  MapPin, 
  DollarSign, 
  ChevronLeft, 
  ChevronRight, 
  UserCheck, 
  Mail, 
  Key, 
  LogIn,
  AlertTriangle,
  UploadCloud 
} from 'lucide-react';

// --- Global Constants and Firebase Setup ---

// Your specific Firebase configuration
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAwyumYvWQXzepLTRwG4FxxVnVJl3QDUHw",
  authDomain: "agency-3c92e.firebaseapp.com",
  projectId: "agency-3c92e",
  storageBucket: "agency-3c92e.firebasestorage.app",
  messagingSenderId: "903864857691",
  appId: "1:903864857691:web:d4ee60d2d90b4d64ad3b7e",
  measurementId: "G-SN3GEE3K79"
};

// Application ID derived from Firebase Config
const appId = FIREBASE_CONFIG.appId; 

// Hardcoded Admin UID for demonstration purposes
const DEMO_ADMIN_UID = 'M83V24A2D8Wknr7nLm5k2QZhRwx1';

const STATUS_OPTIONS = [
  'Pending',
  'Reviewing',
  'Accepted',
  'Rejected'
];

// Comprehensive Document requirements for Chinese universities
const DOCUMENT_REQUIREMENTS = [
    { key: 'passportScan', label: 'Passport Scan (Photo Page)', accept: '.pdf,image/*' },
    { key: 'transcriptOfficial', label: 'Official Academic Transcript', accept: '.pdf' },
    { key: 'graduationCert', label: 'Highest Degree/Graduation Certificate', accept: '.pdf' },
    { key: 'personalStatement', label: 'Personal Statement/Study Plan (800+ words)', accept: '.pdf,.doc,.docx' },
    { key: 'recommendationLetters', label: 'Two Signed Recommendation Letters', accept: '.pdf' },
    { key: 'financialStatement', label: 'Bank Financial Statement Proof', accept: '.pdf' },
    { key: 'medicalForm', label: 'Foreigner Physical Examination Form', accept: '.pdf' },
    { key: 'cvDetailed', label: 'Detailed Academic CV', accept: '.pdf,.doc,.docx' },
];

// Utility function to safely get Firestore paths
const getApplicationCollectionPath = () => {
  return `/artifacts/${appId}/public/data/applications`;
};

// Utility function to get Storage path
const getStoragePath = (userId, docKey, file) => {
  // Use a simple sanitized name and ensure extension is present
  const extension = file.name.split('.').pop();
  return `applications/${userId}/${docKey}_${Date.now()}.${extension}`; // Added timestamp for uniqueness
};


// --- Utility Components ---

const LoadingSpinner = ({ message = 'Loading platform data...' }) => (
  <div className="flex justify-center items-center h-full p-8">
    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
    <p className="ml-3 text-lg text-gray-600">{message}</p>
  </div>
);

const StatusBadge = ({ status }) => {
  const classes = useMemo(() => {
    switch (status) {
      case 'Pending':
        return 'bg-blue-100 text-blue-800';
      case 'Reviewing':
        return 'bg-yellow-100 text-yellow-800';
      case 'Accepted':
      case 'Pre-Accepted':
        return 'bg-green-100 text-green-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }, [status]);

  const Icon = useMemo(() => {
    switch (status) {
      case 'Pending':
        return Clock;
      case 'Reviewing':
        return FileText;
      case 'Accepted':
      case 'Pre-Accepted':
        return CheckCircle;
      case 'Rejected':
        return XCircle;
      default:
        return FileText;
    }
  }, [status]);

  return (
    <span className={`inline-flex items-center px-3 py-1 text-xs font-medium rounded-full ${classes}`}>
      <Icon className="w-3 h-3 mr-1" />
      {status}
    </span>
  );
};

// --- View 0: Authentication Screen ---
const AuthScreen = ({ auth, onAuthSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      let userCredential;
      if (authMode === 'login') {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
      }
      
      onAuthSuccess(userCredential.user.uid);

    } catch (err) {
      console.error("Authentication Error:", err.code, err.message);
      let errorMessage = 'An unexpected error occurred.';
      if (err.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Try logging in.';
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = 'The email address is not valid.';
      } else if (err.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errorMessage = 'Invalid email or password.';
      } else if (err.code === 'auth/operation-not-allowed') {
        errorMessage = 'Sign-up is currently disabled. Please enable "Email/Password" in your Firebase console settings.';
      } else {
        errorMessage = err.message.replace('Firebase: ', '');
      }
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center p-4 md:p-8 min-h-[70vh]">
      <div className="bg-white p-6 md:p-10 rounded-xl shadow-2xl w-full max-w-md border-t-4 border-indigo-600">
        <h2 className="text-3xl font-extrabold text-indigo-700 mb-2 text-center">
          {authMode === 'login' ? 'Welcome Back!' : 'Create Your Student Account'}
        </h2>
        <p className="text-gray-500 mb-8 text-center">
          {authMode === 'login' ? 'Sign in to access your application portal.' : 'Sign up to begin your application to Chinese universities.'}
        </p>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3 mb-4 rounded-lg text-sm" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-6">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 flex items-center mb-1">
              <Mail className="w-4 h-4 mr-2" />
              Email Address
            </span>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" 
              placeholder="you@example.com" 
              required 
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 flex items-center mb-1">
              <Key className="w-4 h-4 mr-2" />
              Password
            </span>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" 
              placeholder="Minimum 6 characters" 
              required 
            />
          </label>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center items-center py-3 px-4 rounded-lg shadow-lg text-base font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition duration-150 ease-in-out disabled:bg-indigo-400"
          >
            {isLoading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : 
              (authMode === 'login' ? <LogIn className="w-5 h-5 mr-2" /> : <UserCheck className="w-5 h-5 mr-2" />)
            }
            {authMode === 'login' ? 'Log In' : 'Sign Up'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setError(null); }}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
          >
            {authMode === 'login' ? "Need an account? Sign Up now." : "Already have an account? Log In."}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- View 1: Home Page (Kept as requested) ---
const HomePage = ({ onLoginClick }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="relative isolate overflow-hidden bg-gray-900 pt-16 shadow-2xl">
        {/* Banner */}
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
          <div className="mx-auto max-w-2xl lg:mx-0">
            <h2 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Your Gateway to Study in <span className="text-red-500">China</span>
            </h2>
            <p className="mt-6 text-lg leading-8 text-gray-300">
              We streamline your admission process, from document preparation to final acceptance, ensuring a smooth transition to your dream university abroad.
            </p>
            <div className="mt-10 flex items-center gap-x-6">
              <button
                onClick={onLoginClick}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-lg font-semibold text-white shadow-md hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition duration-150 ease-in-out"
              >
                Start Your Application Now
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Agency Info Section */}
      <div className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <h2 className="text-base font-semibold leading-7 text-indigo-600">Secure Your Future</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Everything you need, managed in one platform.</p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-4xl">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-10 lg:max-w-none lg:grid-cols-3">
              <div className="flex flex-col text-center p-6 bg-gray-50 rounded-xl shadow-inner">
                <dt className="text-lg font-semibold leading-7 text-gray-900 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 mr-2 text-indigo-500" />
                    Document Preparation
                </dt>
                <dd className="mt-2 text-base leading-7 text-gray-600">Guided checklists and easy upload for transcripts, passports, and personal statements.</dd>
              </div>
              <div className="flex flex-col text-center p-6 bg-gray-50 rounded-xl shadow-inner">
                <dt className="text-lg font-semibold leading-7 text-gray-900 flex items-center justify-center">
                    <MapPin className="w-6 h-6 mr-2 text-indigo-500" />
                    University Matching
                </dt>
                <dd className="mt-2 text-base leading-7 text-gray-600">Access to top universities across Beijing, Shanghai, and Guangzhou.</dd>
              </div>
              <div className="flex flex-col text-center p-6 bg-gray-50 rounded-xl shadow-inner">
                <dt className="text-lg font-semibold leading-7 text-gray-900 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 mr-2 text-indigo-500" />
                    Real-time Tracking
                </dt>
                <dd className="mt-2 text-base leading-7 text-gray-600">Monitor your application status (Reviewing, Accepted) 24/7 online.</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};


// --- View 2: Student Portal Components (Form and Status) ---

const ApplicationForm = ({ db, userId, onSubmission, storage }) => {
  const [step, setStep] = useState(1);
  
  // Step 1: Personal Info State (unchanged)
  const [name, setName] = useState('');
  const [email, setEmail] = useState(''); 
  const [phone, setPhone] = useState('');
  const [educationLevel, setEducationLevel] = useState('Bachelor');
  const [lastSchool, setLastSchool] = useState('');
  const [majorPreference, setMajorPreference] = useState('');

  // Step 2: Document Files State (UPDATED: storing File objects)
  const initialFiles = useMemo(() => {
    return DOCUMENT_REQUIREMENTS.reduce((acc, doc) => ({ ...acc, [doc.key]: null }), {});
  }, []);
  const [documentFiles, setDocumentFiles] = useState(initialFiles);
  const [uploadProgress, setUploadProgress] = useState(initialFiles); // To track individual file upload %
  const [isUploading, setIsUploading] = useState(false);

  // Step 3: Financial & Guarantor Info State (unchanged)
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorRelationship, setSponsorRelationship] = useState('');
  const [sponsorPhone, setSponsorPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);


  const handleFileChange = (key, file) => {
    // UPDATED: Simply store the File object and reset progress
    setUploadProgress(prev => ({ ...prev, [key]: 0 })); 
    setDocumentFiles(prev => ({ ...prev, [key]: file }));
    setSubmitError(null); 
  };


  const handleNextStep = (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (step === 1) {
        // Basic validation for core fields in Step 1
        if (!name || !email || !phone || !educationLevel || !majorPreference || !lastSchool) {
            setSubmitError('Please fill in all personal and academic details before proceeding.');
            return;
        }
    } else if (step === 2) {
        // Validation for all document files in Step 2
        const missingDocs = DOCUMENT_REQUIREMENTS.filter(doc => !documentFiles[doc.key]);
        if (missingDocs.length > 0) {
            setSubmitError(`Please upload all ${DOCUMENT_REQUIREMENTS.length} required documents before proceeding. Missing: ${missingDocs.map(d => d.label).join(', ')}`);
            return;
        }
    }

    setStep(prev => prev + 1);
  };

  // NEW: Firebase Storage Upload Utility
  const uploadFile = useCallback((file, docKey) => {
    return new Promise((resolve, reject) => {
        if (!file) {
            reject(new Error("File object is missing."));
            return;
        }
        
        // 1. Get Storage Reference
        const storageRef = ref(storage, getStoragePath(userId, docKey, file));
        
        // 2. Upload Task
        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on('state_changed', 
            (snapshot) => {
                // Update Progress State
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setUploadProgress(prev => ({ ...prev, [docKey]: progress }));
            }, 
            (error) => {
                console.error(`Upload error for ${docKey}:`, error);
                reject(error);
            }, 
            () => {
                // Success: Get Download URL
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    resolve(downloadURL);
                }).catch(reject);
            }
        );
    });
  }, [storage, userId]);


  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    
    // Final validation for Step 3
    if (!sponsorName || !sponsorRelationship || !sponsorPhone || !emergencyContactName || !emergencyContactPhone) {
        setSubmitError('Please complete all Financial Sponsor and Emergency Contact fields.');
        return;
    }

    // Double check document completion just in case
    const missingDocs = DOCUMENT_REQUIREMENTS.filter(doc => !documentFiles[doc.key]);
    if (missingDocs.length > 0) {
        setSubmitError(`Final check failed: Please upload all ${DOCUMENT_REQUIREMENTS.length} required documents.`);
        setStep(2); // Go back to document step
        return;
    }


    if (isUploading) return; 

    setIsSubmitting(true);
    setIsUploading(true); // Indicate overall upload phase

    try {
        // 1. Upload all documents to Firebase Storage concurrently
        const uploadPromises = DOCUMENT_REQUIREMENTS.map(docReq => 
            uploadFile(documentFiles[docReq.key], docReq.key)
        );

        // Wait for all uploads to complete
        const uploadedUrls = await Promise.all(uploadPromises);
        
        // 2. Map the URLs back to the document keys
        const documentUrls = DOCUMENT_REQUIREMENTS.reduce((acc, docReq, index) => {
            acc[docReq.key] = uploadedUrls[index]; // Use the permanent Storage download URL
            return acc;
        }, {});


        // 3. Prepare the final application data for Firestore
        const newApplication = {
            userId: userId,
            name: name,
            email: email,
            phone: phone,
            education: {
                level: educationLevel,
                lastSchool: lastSchool,
                majorPreference: majorPreference,
            },
            // documentUrls contains the permanent Storage links
            documents: documentUrls, 
            financial: {
                sponsorName,
                sponsorRelationship,
                sponsorPhone,
            },
            emergencyContact: {
                name: emergencyContactName,
                phone: emergencyContactPhone,
            },
            status: 'Pending',
            submittedAt: serverTimestamp(),
        };

        // 4. Save to Firestore
        const appRef = doc(db, getApplicationCollectionPath(), userId);
        await setDoc(appRef, newApplication);
        onSubmission();

    } catch (error) {
        console.error("Error during upload or submission: ", error);
        setSubmitError(`Failed to submit application. Please check console for details. (Error: ${error.message})`);
    } finally {
        setIsUploading(false);
        setIsSubmitting(false);
    }
  };

  // Step Indicator Component (remains unchanged)
  const StepIndicator = ({ currentStep }) => {
    const steps = [
        { id: 1, name: 'Personal & Study', Icon: User },
        { id: 2, name: 'Document Upload', Icon: FileText },
        { id: 3, name: 'Financial & Guarantor', Icon: DollarSign },
    ];
    return (
        <nav className="flex justify-between items-center mb-10 p-4 bg-indigo-50 rounded-xl shadow-inner" aria-label="Progress">
            {steps.map((s, index) => (
                <div key={s.id} className="flex flex-col items-center w-1/3">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold transition-colors duration-300 ${
                        s.id === currentStep
                            ? 'bg-indigo-600 text-white shadow-xl'
                            : s.id < currentStep
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-200 text-gray-500'
                    }`}>
                        {s.id < currentStep ? <CheckCircle className="w-5 h-5" /> : s.id}
                    </div>
                    <p className={`mt-2 text-xs md:text-sm font-medium text-center ${s.id === currentStep ? 'text-indigo-700 font-semibold' : 'text-gray-500'}`}>{s.name}</p>
                </div>
            ))}
        </nav>
    );
  };


  return (
    <div className="bg-white p-4 md:p-8 rounded-xl shadow-2xl border-t-4 border-indigo-600 max-w-4xl mx-auto">
      <h2 className="text-3xl font-extrabold text-indigo-700 mb-6 text-center">China University Application</h2>
      
      <StepIndicator currentStep={step} />

      <form onSubmit={step < 3 ? handleNextStep : handleSubmit} className="space-y-8">
        
        {/* --- Step 1: Personal and Study Information --- */}
        {step === 1 && (
            <section className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center"><User className="w-5 h-5 mr-2 text-indigo-600" /> 1. Personal & Academic Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <label className="block">
                        <span className="text-sm font-medium text-gray-700">Full Name</span>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                    </label>
                    <label className="block">
                        <span className="text-sm font-medium text-gray-700">Email Address (Must match login email)</span>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                    </label>
                    <label className="block">
                        <span className="text-sm font-medium text-gray-700">Phone Number (with Country Code)</span>
                        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" placeholder="+86 123 4567 890" required />
                    </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <label className="block">
                        <span className="text-sm font-medium text-gray-700">Target Education Level</span>
                        <select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 bg-white" required>
                            <option value="Bachelor">Bachelor's Degree</option>
                            <option value="Master">Master's Degree</option>
                            <option value="PhD">PhD Program</option>
                            <option value="Language">Language Study</option>
                        </select>
                    </label>
                    <label className="block md:col-span-2">
                        <span className="text-sm font-medium text-gray-700">Preferred Major/Study Area</span>
                        <input type="text" value={majorPreference} onChange={(e) => setMajorPreference(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" placeholder="e.g., Computer Science, International Trade, Chinese Language" required />
                    </label>
                    <label className="block md:col-span-3">
                        <span className="text-sm font-medium text-gray-700">Name of Last Attended School/University</span>
                        <input type="text" value={lastSchool} onChange={(e) => setLastSchool(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                    </label>
                </div>
            </section>
        )}

        {/* --- Step 2: Document Uploads (Direct File Upload) --- */}
        {step === 2 && (
            <section className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center">
                    <UploadCloud className="w-5 h-5 mr-2 text-indigo-600" /> 2. Required Document Upload
                </h3>
                <p className="text-sm text-gray-600 bg-indigo-50 p-3 rounded-lg border border-indigo-200">
                    Please upload the required documents. We support PDF, image (JPG/PNG), and Word documents.
                </p>

                <div className="grid grid-cols-1 gap-6">
                    {DOCUMENT_REQUIREMENTS.map((docReq, index) => {
                        const file = documentFiles[docReq.key];
                        const progress = uploadProgress[docReq.key];

                        return (
                            <div key={docReq.key} className="block p-3 border border-gray-200 rounded-lg">
                                <span className="text-sm font-medium text-gray-700 block mb-2">
                                    {index + 1}. {docReq.label} <span className="text-red-500">*</span>
                                </span>
                                <label className="flex items-center justify-between cursor-pointer">
                                    <input
                                        type="file"
                                        accept={docReq.accept}
                                        onChange={(e) => handleFileChange(docReq.key, e.target.files[0])}
                                        className="hidden"
                                        required
                                    />
                                    <span className={`flex-grow p-2 rounded-l-lg border ${file ? 'bg-green-100 text-green-700 border-green-300' : 'bg-gray-100 text-gray-600 border-gray-300'}`}>
                                        {file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` : `Click to select file... (${docReq.accept})`}
                                    </span>
                                    <span className="p-2 bg-indigo-600 text-white rounded-r-lg hover:bg-indigo-700 transition">
                                        <UploadCloud className="w-5 h-5" />
                                    </span>
                                </label>
                                {file && progress > 0 && progress < 100 && (
                                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                                        <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
                                        <span className="text-xs text-indigo-700 mt-1 block">{progress.toFixed(0)}% Uploading...</span>
                                    </div>
                                )}
                                {file && progress === 100 && (
                                    <p className="text-xs text-green-600 mt-1 flex items-center">
                                        <CheckCircle className="w-3 h-3 mr-1" /> Ready for submission.
                                    </p>
                                )}
                                {file && submitError && submitError.includes(docReq.key) && (
                                    <p className="text-xs text-red-600 mt-1 flex items-center">
                                        <XCircle className="w-3 h-3 mr-1" /> Upload failed for this file. Please try again.
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        )}
        
        {/* --- Step 3: Financial & Guarantor Details (unchanged) --- */}
        {step === 3 && (
            <section className="space-y-8">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center">
                    <DollarSign className="w-5 h-5 mr-2 text-indigo-600" /> 3. Financial & Emergency Details
                </h3>

                {/* Financial Sponsor / Guarantor Section */}
                <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-200 space-y-4">
                    <h4 className="text-xl font-semibold text-indigo-800">Financial Sponsor / Guarantor Information</h4>
                    <p className="text-sm text-gray-600">The person responsible for your tuition and living expenses while in China (often a parent).</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <label className="block">
                            <span className="text-sm font-medium text-gray-700">Full Name of Sponsor</span>
                            <input type="text" value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                        </label>
                        <label className="block">
                            <span className="text-sm font-medium text-gray-700">Relationship to Applicant</span>
                            <input type="text" value={sponsorRelationship} onChange={(e) => setSponsorRelationship(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required placeholder="e.g., Father, Guardian, Self" />
                        </label>
                    </div>
                    <label className="block">
                        <span className="text-sm font-medium text-gray-700">Sponsor Contact Phone Number (with Country Code)</span>
                        <input type="tel" value={sponsorPhone} onChange={(e) => setSponsorPhone(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                    </label>
                </div>

                {/* Emergency Contact Section */}
                <div className="bg-red-50 p-6 rounded-xl border border-red-200 space-y-4">
                    <h4 className="text-xl font-semibold text-red-800">Emergency Contact Information</h4>
                    <p className="text-sm text-gray-600">This contact will be used only in case of a severe medical or personal crisis.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <label className="block">
                            <span className="text-sm font-medium text-gray-700">Full Name of Emergency Contact</span>
                            <input type="text" value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                        </label>
                        <label className="block">
                            <span className="text-sm font-medium text-gray-700">Emergency Contact Phone Number</span>
                            <input type="tel" value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3" required />
                        </label>
                    </div>
                </div>

            </section>
        )}

        {submitError && (
          <p className="text-red-600 text-sm font-medium p-3 bg-red-50 rounded-lg border border-red-200">
            Submission Error: {submitError}
          </p>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-4 border-t border-gray-200">
            {step > 1 && (
                <button
                    type="button"
                    onClick={() => setStep(prev => prev - 1)}
                    className="flex items-center py-2 px-4 rounded-lg text-sm font-medium text-indigo-600 bg-white border border-indigo-300 hover:bg-indigo-50 transition duration-150"
                >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Back
                </button>
            )}
            
            {step < 3 ? (
                <button
                    type="submit"
                    className="flex items-center ml-auto py-2 px-4 rounded-lg shadow-md text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition duration-150"
                >
                    Next Step: {step === 1 ? 'Documents' : 'Financial'}
                    <ChevronRight className="w-4 h-4 ml-2" />
                </button>
            ) : (
                <button
                    type="submit"
                    disabled={isSubmitting || isUploading}
                    className="w-full md:w-auto ml-auto flex justify-center items-center py-3 px-6 rounded-lg shadow-xl text-base font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition duration-150 ease-in-out disabled:bg-green-400"
                >
                    {(isSubmitting || isUploading) ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <UserCheck className="w-5 h-5 mr-2" />}
                    {(isSubmitting || isUploading) ? 'Uploading and Submitting...' : 'Finalize and Submit Application'}
                </button>
            )}
        </div>
      </form>
    </div>
  );
};

const StudentPortal = ({ db, userId, application, storage }) => {
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const handleSubmissionSuccess = useCallback(() => {
    setHasSubmitted(true);
    // Automatically fade out the success message after a few seconds
    setTimeout(() => setHasSubmitted(false), 5000);
  }, []);

  if (!db || !userId || !storage) {
    return <LoadingSpinner />;
  }

  // --- View: Application Status ---
  if (application) {
    const submittedDate = application.submittedAt?.toDate ? application.submittedAt.toDate().toLocaleDateString() : 'N/A';
    const submittedTime = application.submittedAt?.toDate ? application.submittedAt.toDate().toLocaleTimeString() : '';

    return (
      <div className="p-4 md:p-8 space-y-8 max-w-4xl mx-auto">
        <h1 className="text-4xl font-extrabold text-indigo-800 text-center">Your Application Tracker</h1>
        <p className="text-lg text-gray-600 mt-2 text-center">Your submission status updates instantly as the agency reviews your documents.</p>

        <div className="bg-white p-6 md:p-8 rounded-xl shadow-2xl border-t-4 border-indigo-600">
          <div className="flex justify-between items-center mb-4 border-b pb-4">
            <div>
              <p className="text-sm text-gray-500">Submitted On</p>
              <p className="text-lg font-semibold text-gray-800">{submittedDate} at {submittedTime}</p>
            </div>
            <div className="text-right">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Current Status</h3>
              <StatusBadge status={application.status} />
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xl font-semibold text-indigo-600 mb-2">Agency Feedback</h3>
            <p className="mt-1 text-gray-700 bg-indigo-50 p-3 rounded-lg border border-indigo-200">
              {application.status === 'Pending' && 'Your application has been received and your uploaded documents are being reviewed for completeness.'}
              {application.status === 'Reviewing' && 'The agency is actively reviewing your academic profile and documents. Please ensure all uploaded files are correct.'}
              {application.status === 'Accepted' && 'Fantastic News! You have been accepted. Contact your agent to proceed with enrollment in China.'}
              {application.status === 'Rejected' && 'We are sorry. Your application was declined. An explanation will be sent to your email.'}
            </p>
          </div>

          <h3 className="text-xl font-semibold text-gray-800 mb-4">Uploaded Documents (Downloadable)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg">
            {DOCUMENT_REQUIREMENTS.map((doc) => (
                <p key={doc.key}>
                    <span className="font-medium text-gray-600">{doc.label}:</span>
                    {application.documents?.[doc.key] ? (
                        <a href={application.documents[doc.key]} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:underline block break-all flex items-center">
                            <FileText className="inline w-4 h-4 mr-1" />
                            View/Download File
                        </a>
                    ) : (
                        <span className="text-red-500">File Missing</span>
                    )}
                </p>
            ))}
          </div>

          <h3 className="text-xl font-semibold text-gray-800 mb-4 mt-6 border-t pt-4">Financial & Emergency Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg">
              <p><span className="font-medium text-gray-600">Sponsor Name:</span> {application.financial?.sponsorName || 'N/A'}</p>
              <p><span className="font-medium text-gray-600">Sponsor Relationship:</span> {application.financial?.sponsorRelationship || 'N/A'}</p>
              <p><span className="font-medium text-gray-600">Emergency Contact:</span> {application.emergencyContact?.name || 'N/A'}</p>
              <p><span className="font-medium text-gray-600">Contact Phone:</span> {application.emergencyContact?.phone || 'N/A'}</p>
          </div>
        </div>
      </div>
    );
  }

  // --- View: Application Form ---
  return (
    <div className="p-4 md:p-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-gray-900">Welcome to Your Application Portal!</h1>
        <p className="text-lg text-gray-600 mt-2">To start, please complete all three steps of your professional application below.</p>
      </div>
      {hasSubmitted && (
        <div className="bg-green-50 border-l-4 border-green-400 text-green-700 p-4 rounded-lg max-w-4xl mx-auto mb-6" role="alert">
          <p className="font-bold">Submission Successful!</p>
          <p>Your application is now under review. This page will automatically update with your status.</p>
        </div>
      )}
      <ApplicationForm db={db} userId={userId} onSubmission={handleSubmissionSuccess} storage={storage} />
    </div>
  );
};


// --- View 3: Admin CRM Components (Updated to reflect new file links) ---

const AdminCRM = ({ db, applications }) => {
  const [filter, setFilter] = useState('All'); 
  const [searchTerm, setSearchTerm] = useState('');

  const updateApplicationStatus = useCallback(async (appId, newStatus) => {
    if (!db) return;
    try {
      const appRef = doc(db, getApplicationCollectionPath(), appId);
      await updateDoc(appRef, { status: newStatus });
    } catch (error) {
      console.error("Error updating status:", error);
    }
  }, [db]);

  const filteredAndSortedApplications = useMemo(() => {
    let list = applications;

    // 1. Filter by Status
    if (filter !== 'All') {
      list = list.filter(app => app.status === filter);
    }

    // 2. Filter by Search Term (Name or User ID)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(app =>
        app.name?.toLowerCase().includes(term) ||
        app.userId?.toLowerCase().includes(term)
      );
    }

    // 3. Sort by Submission Date (Newest first)
    return list.sort((a, b) => {
      const timeA = a.submittedAt?.toMillis ? a.submittedAt.toMillis() : 0;
      const timeB = b.submittedAt?.toMillis ? b.submittedAt.toMillis() : 0;
      return timeB - timeA;
    });
  }, [applications, filter, searchTerm]);


  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-4xl font-extrabold text-indigo-800 border-b pb-4">Admission Management CRM</h1>

      {/* Control Bar */}
      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 flex flex-col md:flex-row gap-4">
        {/* Search */}
        <input
          type="text"
          placeholder="Search by Student Name or User ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-grow p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
        />

        {/* Filter */}
        <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            >
                <option value="All">All Statuses ({applications.length})</option>
                {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status} ({applications.filter(app => app.status === status).length})</option>
                ))}
            </select>
        </div>
      </div>

      <div className="text-sm text-gray-600 font-medium">
          {filteredAndSortedApplications.length} application{filteredAndSortedApplications.length !== 1 ? 's' : ''} found matching the current criteria.
      </div>
      
      {/* Application List / No Results Message */}
      <div className="space-y-4">
        {filteredAndSortedApplications.length > 0 ? (
            filteredAndSortedApplications.map((app) => (
                <div key={app.userId} className="bg-white p-5 rounded-xl shadow-lg border-l-4 border-indigo-500 transition hover:shadow-xl">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-3 border-b pb-3">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">{app.name}</h2>
                            <p className="text-sm text-gray-500">{app.email} | Tel: {app.phone}</p>
                            <p className="text-xs font-mono text-indigo-400 mt-1">
                                Student ID: {app.userId} | Target: {app.education?.level} in {app.education?.majorPreference}
                            </p>
                        </div>
                        <div className="mt-3 md:mt-0">
                            <StatusBadge status={app.status} />
                            <p className="text-xs text-gray-400 mt-1">Submitted: {app.submittedAt?.toDate().toLocaleDateString()}</p>
                        </div>
                    </div>

                    {/* Document Links */}
                    <div className="mb-4 text-sm border-b pb-3 grid grid-cols-2 md:grid-cols-3 gap-y-2">
                        <span className="font-semibold text-gray-700 col-span-full">Uploaded Documents (Opens in new tab for Preview/Download):</span>
                        {DOCUMENT_REQUIREMENTS.map(doc => (
                            <div key={doc.key}>
                                <span className="text-gray-600 font-medium">{doc.label}:</span>
                                {app.documents?.[doc.key] ? (
                                    <a href={app.documents[doc.key]} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:text-green-800 flex items-center text-xs overflow-hidden whitespace-nowrap text-ellipsis font-bold">
                                        <FileText className="inline w-3 h-3 mr-1 flex-shrink-0" />
                                        VIEW / DOWNLOAD
                                    </a>
                                ) : (
                                    <span className="text-red-500 text-xs">File Missing</span>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Status Update Action */}
                    <div className="flex flex-wrap items-center space-y-2 md:space-y-0 md:space-x-4">
                        <span className="text-base font-medium text-gray-700">Action: Update Status</span>
                        <select
                            value={app.status}
                            onChange={(e) => updateApplicationStatus(app.userId, e.target.value)}
                            className="p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                        >
                            {STATUS_OPTIONS.map(status => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>
                </div>
            ))
        ) : (
            <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-300 text-yellow-800 flex items-center shadow-lg">
                <AlertTriangle className="w-6 h-6 mr-3 flex-shrink-0" />
                <div>
                    <p className="font-bold">No Applications Found</p>
                    <p className="text-sm">
                        The current filter **'{filter}'** returned no results. Try switching the filter to **'All Statuses'** or refresh the page to ensure the real-time data listener is active.
                    </p>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};


// --- Main Application Component (The Router) ---

const App = () => {
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [storage, setStorage] = useState(null); // NEW: Storage state
  const [userId, setUserId] = useState(null); 
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [applications, setApplications] = useState([]);
  const [currentPage, setCurrentPage] = useState('home'); 

  // Check if the current user ID matches the hardcoded admin ID
  const isAdmin = userId === DEMO_ADMIN_UID;

  // 1. Initialize Firebase and Handle Authentication
  useEffect(() => {
    // 1. Initialize App using the provided config
    const app = initializeApp(FIREBASE_CONFIG);
    const firestore = getFirestore(app);
    const authInstance = getAuth(app);
    const storageInstance = getStorage(app); // NEW: Initialize Storage
    
    setDb(firestore);
    setAuth(authInstance);
    setStorage(storageInstance); // NEW: Set Storage instance

    const signIn = async () => {
      try {
        // Use signInAnonymously if __initial_auth_token isn't available, 
        // otherwise we would use signInWithCustomToken(__initial_auth_token);
        await signInAnonymously(authInstance);
      } catch (error) {
        console.error("Firebase Auth Error during initial sign-in:", error);
      }
    };

    const unsubscribe = onAuthStateChanged(authInstance, (user) => {
      if (user) {
        const uid = user.uid;
        setUserId(uid); 
        
        // --- Determine default page based on role ---
        if (uid === DEMO_ADMIN_UID) {
            setCurrentPage('admin-crm'); // Admin goes straight to CRM
        } else if (currentPage === 'home' || currentPage === 'auth') {
            setCurrentPage('student-portal'); // Student goes straight to Portal
        }

      } else {
        setUserId(null);
        setCurrentPage('home'); 
      }
      setIsAuthReady(true);
    });

    signIn();
    return () => unsubscribe();
  }, []);

  // 2. Fetch Applications in Real-time (Snapshot Listener)
  useEffect(() => {
    if (!db || !isAuthReady) return;

    const applicationsCol = collection(db, getApplicationCollectionPath());
    const q = applicationsCol;

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allApplications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })).filter(app => app.userId);

      setApplications(allApplications);
    }, (error) => {
      console.error("Firestore snapshot error:", error);
    });

    return () => unsubscribe();
  }, [db, isAuthReady]);

  // Handler for Log In/Sign Up on Home Page
  const handleLoginClick = () => {
    setCurrentPage('auth');
  };
  
  const handleLogout = () => {
    if (auth) {
        signOut(auth).then(() => {
            // onAuthStateChanged listener handles state cleanup
        }).catch((error) => {
            console.error("Sign out error:", error);
        });
    }
  };

  // Common Header Component (remains unchanged)
  const Header = () => (
    <header className="bg-white shadow-lg sticky top-0 z-10">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        <button onClick={() => setCurrentPage('home')} className="text-3xl font-extrabold text-indigo-700 flex items-center hover:text-indigo-500 transition duration-150">
          <Home className="w-7 h-7 mr-2" />
          ChinaEdu Agency
        </button>

        <div className="flex items-center space-x-4">
          {userId && (
            <div className="flex items-center space-x-3">
                <span className={`text-sm font-medium flex items-center ${isAdmin ? 'text-red-600' : 'text-gray-700'}`}>
                    <User className="w-5 h-5 mr-1 text-indigo-500" />
                    Role: <span className="font-bold ml-1">{isAdmin ? 'Admin' : 'Student'}</span>
                </span>
                <button
                    onClick={handleLogout}
                    className="flex items-center text-sm font-medium text-red-600 hover:text-red-800 transition duration-150"
                >
                    <LogOut className="w-4 h-4 mr-1" />
                    Logout
                </button>
            </div>
          )}

          {!userId && (
            <button
              onClick={() => setCurrentPage('auth')}
              className="px-4 py-2 text-sm font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition duration-150"
            >
              Log In / Sign Up
            </button>
          )}
        </div>
      </div>
    </header>
  );

  const renderPage = () => {
    if (!isAuthReady || !db || !auth || !storage) {
        return <LoadingSpinner message="Connecting to Firebase services..." />;
    }

    if (currentPage === 'home' && !userId) {
        return <HomePage onLoginClick={handleLoginClick} />;
    }

    if (currentPage === 'auth' && !userId) {
        const onAuthSuccess = (uid) => setCurrentPage(uid === DEMO_ADMIN_UID ? 'admin-crm' : 'student-portal');
        return <AuthScreen auth={auth} onAuthSuccess={onAuthSuccess} />;
    }

    // --- Protected Routes ---

    // Find the current user's application (for StudentPortal view)
    const currentUserApplication = applications.find(app => app.userId === userId);

    if (currentPage === 'student-portal' && userId && !isAdmin) {
        return <StudentPortal db={db} userId={userId} application={currentUserApplication} storage={storage} />;
    }

    if (currentPage === 'admin-crm' && isAdmin) {
        return <AdminCRM db={db} applications={applications} />;
    }
    
    // Fallback if a student somehow lands on the admin page or vice versa
    if (userId && !isAdmin) return <StudentPortal db={db} userId={userId} application={currentUserApplication} storage={storage} />;
    if (userId && isAdmin) return <AdminCRM db={db} applications={applications} />;
    
    // Default fallback to home if logic fails
    return <HomePage onLoginClick={handleLoginClick} />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-7xl mx-auto pb-12">
        {renderPage()}
      </main>
    </div>
  );
};

export default App;
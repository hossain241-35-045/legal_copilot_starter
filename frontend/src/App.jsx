import { cloneElement, createContext, isValidElement, useContext, useEffect, useState } from 'react';
import AIChat from './AIChat';
import LawyerRecommender from './LawyerRecommender';

const API = 'http://127.0.0.1:8000';

const LanguageContext = createContext('en');

const bnTranslations = {
  'LEGAL INFORMATION ASSISTANT': 'আইনি তথ্য সহায়ক',
  'BANGLADESH-FOCUSED LEGAL INFORMATION': 'বাংলাদেশভিত্তিক আইনি তথ্য',
  'Clarity begins with': 'স্পষ্ট ধারণার শুরু',
  'the right information.': 'সঠিক তথ্যের মাধ্যমে।',
  'Sign in to your workspace to explore selected legal materials, review documents and prepare for a professional consultation.': 'নির্বাচিত আইনি তথ্য দেখতে, নথি পর্যালোচনা করতে এবং আইনজীবীর সঙ্গে পরামর্শের প্রস্তুতি নিতে আপনার অ্যাকাউন্টে প্রবেশ করুন।',
  'Academic prototype v0.6': 'একাডেমিক প্রোটোটাইপ v0.6',
  'Information support only · Not legal advice · Fictional demo lawyer profiles': 'শুধু তথ্যভিত্তিক সহায়তা · আইনি পরামর্শ নয় · আইনজীবীদের প্রোফাইলগুলো কাল্পনিক নমুনা',
  'SECURE WORKSPACE ACCESS': 'নিরাপদ ওয়ার্কস্পেসে প্রবেশ',
  'Welcome back': 'স্বাগতম',
  'Choose your account type to continue.': 'চালিয়ে যেতে আপনার অ্যাকাউন্টের ধরন বেছে নিন।',
  'Choose account type': 'অ্যাকাউন্টের ধরন বেছে নিন',
  'User': 'ব্যবহারকারী',
  'Admin': 'অ্যাডমিন',
  'User account action': 'ব্যবহারকারীর অ্যাকাউন্ট কার্যক্রম',
  'Sign in': 'লগইন',
  'Create account': 'নতুন অ্যাকাউন্ট খুলুন',
  'Full name': 'পুরো নাম',
  'Your full name': 'আপনার পুরো নাম',
  'Email address': 'ইমেইল ঠিকানা',
  'Password': 'পাসওয়ার্ড',
  'Enter your password': 'আপনার পাসওয়ার্ড লিখুন',
  'Forgot password?': 'পাসওয়ার্ড ভুলে গেছেন?',
  'Account recovery': 'অ্যাকাউন্ট পুনরুদ্ধার',
  'Follow the steps below to verify your email and set a new password.': 'ইমেইল যাচাই করে নতুন পাসওয়ার্ড সেট করতে নিচের ধাপগুলো অনুসরণ করুন।',
  'Reset your password': 'পাসওয়ার্ড রিসেট করুন',
  'Enter your account email and we will send a one-time code if the account exists.': 'আপনার অ্যাকাউন্টের ইমেইল লিখুন। অ্যাকাউন্ট থাকলে একটি একবার ব্যবহারযোগ্য কোড পাঠানো হবে।',
  'Send verification code': 'যাচাই কোড পাঠান',
  'Enter the 6-digit code sent to': 'এই ঠিকানায় পাঠানো ৬ সংখ্যার কোড লিখুন:',
  '6-digit email code': '৬ সংখ্যার ইমেইল কোড',
  'Verify code': 'কোড যাচাই করুন',
  'Use a different email': 'অন্য ইমেইল ব্যবহার করুন',
  'Choose a new password': 'নতুন পাসওয়ার্ড দিন',
  'New password': 'নতুন পাসওয়ার্ড',
  'Confirm new password': 'নতুন পাসওয়ার্ড আবার লিখুন',
  'Save new password': 'নতুন পাসওয়ার্ড সংরক্ষণ করুন',
  'Back to sign in': 'লগইনে ফিরে যান',
  'The new passwords do not match.': 'নতুন পাসওয়ার্ড দুটি মেলেনি।',
  'Email verified. You can now set a new password.': 'ইমেইল যাচাই হয়েছে। এখন নতুন পাসওয়ার্ড দিন।',
  'Password reset successfully. Sign in using your new password.': 'পাসওয়ার্ড পরিবর্তন হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।',
  'Please wait…': 'অনুগ্রহ করে অপেক্ষা করুন…',
  'Create user account': 'ব্যবহারকারী অ্যাকাউন্ট তৈরি করুন',
  'Sign in as administrator': 'অ্যাডমিন হিসেবে লগইন',
  'Sign in to workspace': 'ওয়ার্কস্পেসে প্রবেশ করুন',
  'Administrator access': 'অ্যাডমিন প্রবেশাধিকার',
  'Admin accounts are provisioned by the project administrator through the backend environment configuration. Public sign-up cannot create an admin account.': 'অ্যাডমিন অ্যাকাউন্ট শুধু প্রজেক্ট অ্যাডমিন backend configuration থেকে তৈরি করেন। সাধারণ sign-up থেকে অ্যাডমিন অ্যাকাউন্ট তৈরি করা যায় না।',
  'Your account stays protected': 'আপনার অ্যাকাউন্ট সুরক্ষিত',
  'Passwords are hashed by the backend. Use a disposable academic-demo account and never enter a personal password.': 'Backend পাসওয়ার্ড নিরাপদভাবে hash করে রাখে। একাডেমিক ডেমোর জন্য আলাদা অ্যাকাউন্ট ব্যবহার করুন; ব্যক্তিগত পাসওয়ার্ড দেবেন না।',
  'Backend connected': 'Backend সংযুক্ত',
  'Checking backend…': 'Backend সংযোগ পরীক্ষা হচ্ছে…',
  'Backend not connected': 'Backend সংযুক্ত নয়',
  'Backend not checked': 'Backend পরীক্ষা করা হয়নি',
  'Checking…': 'পরীক্ষা হচ্ছে…',
  'Check connection': 'সংযোগ পরীক্ষা করুন',
  'WORKSPACE': 'ওয়ার্কস্পেস',
  'Main navigation': 'প্রধান নেভিগেশন',
  'Overview': 'সারসংক্ষেপ',
  'Ask in English / বাংলা': 'প্রশ্ন করুন — English / বাংলা',
  'AI Legal Chatbot': 'এআই আইনি চ্যাটবট',
  'Document assistant': 'নথি সহায়ক',
  'Admin panel': 'অ্যাডমিন প্যানেল',
  'Find a lawyer': 'আইনজীবী খুঁজুন',
  'Issue navigator': 'সমস্যা অনুযায়ী নির্দেশনা',
  'My private history': 'আমার ব্যক্তিগত ইতিহাস',
  'Legal glossary': 'আইনি শব্দকোষ',
  'Consultation prep': 'পরামর্শের প্রস্তুতি',
  'ACADEMIC PROJECT': 'একাডেমিক প্রজেক্ট',
  'Bangladesh-focused legal information and document assistance.': 'বাংলাদেশের আইনি তথ্য ও নথি সহায়তা ব্যবস্থা।',
  'Prototype v0.6': 'প্রোটোটাইপ v0.6',
  'Workspace': 'ওয়ার্কস্পেস',
  'Development environment': 'ডেভেলপমেন্ট পরিবেশ',
  'Sign out': 'লগআউট',
  'YOUR LEGAL INFORMATION WORKSPACE': 'আপনার আইনি তথ্যের ওয়ার্কস্পেস',
  'Explore Bangladesh legal information, prepare for a lawyer consultation and review sample directory profiles with transparent prototype fee fields.': 'বাংলাদেশের আইনি তথ্য জানুন, আইনজীবীর সঙ্গে পরামর্শের প্রস্তুতি নিন এবং নমুনা ফি-সহ ডেমো প্রোফাইল দেখুন।',
  'Important:': 'গুরুত্বপূর্ণ:',
  'This is an academic prototype. It does not provide legal advice. Lawyer profiles and fees are fictional sample data, not real recommendations, credentials or offers. Verify legal information with a qualified professional.': 'এটি একটি একাডেমিক প্রোটোটাইপ; এটি আইনি পরামর্শ দেয় না। আইনজীবীদের প্রোফাইল ও ফি সম্পূর্ণ কাল্পনিক নমুনা—বাস্তব সুপারিশ, যোগ্যতা বা সেবার প্রস্তাব নয়। যোগ্য আইনজীবীর কাছ থেকে আইনি তথ্য যাচাই করে নিন।',
  'DEVELOPMENT CHECK': 'ডেভেলপমেন্ট পরীক্ষা',
  'Backend connection': 'Backend সংযোগ',
  'Connecting to the backend...': 'Backend-এর সঙ্গে সংযোগ করা হচ্ছে...',
  'Connected': 'সংযুক্ত',
  'Checking...': 'পরীক্ষা হচ্ছে...',
  'Not connected': 'সংযুক্ত নয়',
  'Not checked': 'পরীক্ষা করা হয়নি',
  'Check backend': 'Backend পরীক্ষা করুন',
  'What is included in this prototype': 'এই প্রোটোটাইপে যা রয়েছে',
  'Current implementation scope': 'বর্তমান বাস্তবায়নের পরিধি',
  'PRODUCT MODULES': 'সিস্টেমের ফিচারসমূহ',
  'Legal Q&A': 'আইনি প্রশ্নোত্তর',
  'Retrieve passages from the selected legal corpus with an insufficient-source fallback.': 'নির্বাচিত আইনি তথ্যভান্ডার থেকে প্রাসঙ্গিক অংশ খুঁজে দেখায়; যথেষ্ট তথ্য না থাকলে তা জানায়।',
  'Lawyer directory': 'আইনজীবী তালিকা',
  'Search demo profiles by legal expertise, district, mode and sample fee.': 'আইনি দক্ষতা, জেলা, পরামর্শের ধরন ও নমুনা ফি দিয়ে ডেমো প্রোফাইল খুঁজুন।',
  'Private history': 'ব্যক্তিগত ইতিহাস',
  'Signed-in users can view and delete only their own saved question history.': 'লগইন করা ব্যবহারকারীরা শুধু নিজের সংরক্ষিত প্রশ্ন দেখতে ও মুছতে পারেন।',
  'Preparation tools': 'প্রস্তুতির সরঞ্জাম',
  'Issue navigator, glossary and consultation checklist organise information.': 'সমস্যা নির্দেশিকা, শব্দকোষ ও পরামর্শের চেকলিস্ট তথ্য গুছিয়ে নিতে সাহায্য করে।',
  'Document assistant': 'নথি সহায়ক',
  'Extract text from PDF, DOCX and TXT files, produce an extractive overview and highlight clauses for human review.': 'PDF, DOCX ও TXT ফাইল থেকে লেখা বের করে সারসংক্ষেপ ও পর্যালোচনার জন্য গুরুত্বপূর্ণ শব্দ দেখায়।',
  'Bangla legal Q&A': 'বাংলা আইনি প্রশ্নোত্তর',
  'Match a limited set of Bangla legal terms to curated Bangla notes in the lease-law corpus.': 'ভাড়াসংক্রান্ত আইনি তথ্যভান্ডারের নির্দিষ্ট কিছু বাংলা শব্দের সঙ্গে সংরক্ষিত বাংলা ব্যাখ্যা মেলায়।',
  'Admin source tools': 'অ্যাডমিনের তথ্যসূত্র ব্যবস্থাপনা',
  'Administrators can add, edit and deactivate supplementary legal-source entries.': 'অ্যাডমিন অতিরিক্ত আইনি তথ্যসূত্র যোগ, সম্পাদনা ও নিষ্ক্রিয় করতে পারেন।',
  'Working demo': 'কার্যকর ডেমো',
  'Working API': 'কার্যকর API',
  'Guidance tool': 'নির্দেশনামূলক টুল',
  'Limited corpus': 'সীমিত তথ্যভান্ডার',
  'Admin only': 'শুধু অ্যাডমিন',
  'LEGAL QUESTION': 'আইনি প্রশ্ন',
  'Ask a legal question': 'আইন বিষয়ে প্রশ্ন করুন',
  'Curated knowledge-base retrieval': 'সংরক্ষিত আইনি তথ্য থেকে উত্তর খোঁজা',
  'Your question about Bangladesh law / বাংলাদেশে আইন সম্পর্কিত প্রশ্ন': 'বাংলাদেশের আইন সম্পর্কে আপনার প্রশ্ন লিখুন',
  'English or বাংলা: ভাড়ার চুক্তি বাতিল করতে কত দিনের নোটিশ দিতে হয়?': 'যেমন: ভাড়ার চুক্তি বাতিল করতে কত দিনের নোটিশ দিতে হয়?',
  'characters · Minimum 5': 'অক্ষর · কমপক্ষে ৫টি অক্ষর',
  'Sending...': 'পাঠানো হচ্ছে...',
  'Submit question': 'প্রশ্ন জমা দিন',
  'RESULT:': 'ফলাফল:',
  'GROUNDED PROTOTYPE': 'তথ্যসূত্র-ভিত্তিক প্রোটোটাইপ',
  'INSUFFICIENT SOURCE': 'যথেষ্ট তথ্যসূত্র নেই',
  'Answer type: Curated source summary (not AI-generated)': 'উত্তরের ধরন: সংরক্ষিত তথ্যের সারাংশ (AI তৈরি নয়)',
  'Retrieval:': 'তথ্য খোঁজার পদ্ধতি:',
  'Matching passages:': 'মিলে যাওয়া তথ্যের অংশ:',
  'Open source ↗': 'মূল তথ্যসূত্র খুলুন ↗',
  '· Accessed': '· দেখা হয়েছে',
  'Current corpus: selected lease provisions from the Transfer of Property Act, 1882. Bangla matching uses a small curated vocabulary and stored Bangla notes; no LLM translation or answer generation is used.': 'বর্তমান তথ্যভান্ডারে Transfer of Property Act, 1882-এর নির্বাচিত ভাড়া-সংক্রান্ত ধারা রয়েছে। বাংলা প্রশ্ন মেলাতে সীমিত কিছু শব্দ ও সংরক্ষিত বাংলা ব্যাখ্যা ব্যবহার করা হয়; LLM দিয়ে অনুবাদ বা উত্তর তৈরি করা হয় না।',
  "Review a document's text": 'নথির লেখা পর্যালোচনা করুন',
  'PDF · DOCX · TXT · 5 MB maximum': 'PDF · DOCX · TXT · সর্বোচ্চ ৫ MB',
  'Sign in before uploading. The application does not retain the upload after the request or save it to permanent document storage. The upload parser may use temporary spool storage while handling the request. Do not upload confidential client documents. This tool extracts text and flags terms for review; it does not provide legal advice.': 'ফাইল আপলোডের আগে লগইন করুন। অনুরোধ সম্পন্ন হওয়ার পর অ্যাপ ফাইল স্থায়ীভাবে সংরক্ষণ করে না। প্রক্রিয়াকরণের সময় অস্থায়ী স্টোরেজ ব্যবহার হতে পারে। গোপনীয় ক্লায়েন্ট নথি আপলোড করবেন না। এই টুল শুধু লেখা বের করে কিছু শব্দ পর্যালোচনার জন্য চিহ্নিত করে; আইনি পরামর্শ দেয় না।',
  'Choose a document': 'একটি নথি নির্বাচন করুন',
  'Supported formats: PDF, DOCX, TXT, JPG and PNG': 'সমর্থিত ফরম্যাট: PDF, DOCX ও TXT',
  'Analysing...': 'বিশ্লেষণ হচ্ছে...',
  'Analyse document': 'নথি বিশ্লেষণ করুন',
  'Sign in from the private history section before using this tool.': 'এই টুল ব্যবহারের আগে ব্যক্তিগত ইতিহাস বিভাগ থেকে লগইন করুন।',
  'DOCUMENT TEXT REVIEW ·': 'নথির লেখা পর্যালোচনা ·',
  'extracted characters': 'অক্ষর বের করা হয়েছে',
  'Extractive overview': 'লেখা থেকে তৈরি সারসংক্ষেপ',
  'Key text points': 'গুরুত্বপূর্ণ বিষয়',
  'Terms to review': 'পর্যালোচনার শব্দ/শর্ত',
  'No configured review terms were found in the extracted text. This does not mean the document is risk-free.': 'বের করা লেখায় নির্ধারিত পর্যালোচনার কোনো শব্দ পাওয়া যায়নি। এর অর্থ এই নয় যে নথিটি ঝুঁকিমুক্ত।',
  'LAWYER DISCOVERY': 'আইনজীবী খোঁজা',
  'Find a lawyer by expertise': 'দক্ষতা অনুযায়ী আইনজীবী খুঁজুন',
  'Fictional demonstration profiles only': 'শুধু কাল্পনিক ডেমো প্রোফাইল',
  'Demo directory: every profile and fee below is fictional sample data. No real lawyer is listed or verified, and no appointment or payment can be made through this prototype.': 'ডেমো তালিকার সব প্রোফাইল ও ফি কাল্পনিক নমুনা। এখানে কোনো বাস্তব আইনজীবী তালিকাভুক্ত বা যাচাইকৃত নন; এই প্রোটোটাইপ দিয়ে অ্যাপয়েন্টমেন্ট বা পেমেন্ট করা যায় না।',
  'Search lawyer by name or legal topic': 'আইনজীবীর নাম বা আইনি বিষয় দিয়ে খুঁজুন',
  'Search lawyer name (e.g. Demo Lawyer 01)': 'আইনজীবীর নাম লিখুন (যেমন: Demo Lawyer 01)',
  'Clear lawyer search': 'আইনজীবীর খোঁজ মুছুন',
  'All expertise': 'সব ধরনের দক্ষতা',
  'Family Law': 'পারিবারিক আইন',
  'Property Law': 'সম্পত্তি আইন',
  'Criminal Law': 'ফৌজদারি আইন',
  'Company Law': 'কোম্পানি আইন',
  'Employment Law': 'চাকরি ও শ্রম আইন',
  'Consumer Rights': 'ভোক্তা অধিকার',
  'Tenancy': 'ভাড়া ও ভাড়াটিয়া আইন',
  'All districts': 'সব জেলা',
  'Dhaka': 'ঢাকা',
  'Chattogram': 'চট্টগ্রাম',
  'Rajshahi': 'রাজশাহী',
  'Sylhet': 'সিলেট',
  'Khulna': 'খুলনা',
  'Consultation mode filter': 'পরামর্শের ধরন',
  'Any mode': 'যেকোনো মাধ্যম',
  'Online': 'অনলাইন',
  'In-person': 'সরাসরি',
  'Maximum sample fee in BDT': 'সর্বোচ্চ নমুনা ফি (টাকা)',
  'Max sample fee (৳)': 'সর্বোচ্চ নমুনা ফি (৳)',
  'Searching the directory…': 'আইনজীবীর তালিকায় খোঁজা হচ্ছে…',
  'Directory unavailable': 'আইনজীবীর তালিকা পাওয়া যাচ্ছে না',
  'matching': 'জনের সঙ্গে মিলেছে',
  'profile': 'প্রোফাইল',
  'profiles': 'প্রোফাইল',
  'Clear all filters': 'সব ফিল্টার মুছুন',
  'Make sure the backend is running.': 'Backend চালু আছে কি না নিশ্চিত করুন।',
  'Could not find a lawyer matching': 'এই নামে কোনো আইনজীবী পাওয়া যায়নি',
  'No lawyer profiles match these filters.': 'এই ফিল্টার অনুযায়ী কোনো আইনজীবীর প্রোফাইল পাওয়া যায়নি।',
  'No demo profile matches that name or search term. Check the spelling, try part of the name, or search by legal expertise.': 'এই নাম বা শব্দের সঙ্গে কোনো ডেমো প্রোফাইল মেলেনি। বানান পরীক্ষা করুন, নামের অংশ দিয়ে খুঁজুন অথবা আইনি দক্ষতা দিয়ে খুঁজে দেখুন।',
  'Try changing your filters or clear them to see all available demo profiles.': 'ফিল্টার পরিবর্তন করুন অথবা সব ডেমো প্রোফাইল দেখতে ফিল্টার মুছে দিন।',
  'Clear search and filters': 'খোঁজ ও সব ফিল্টার মুছুন',
  'DEMO PROFILE': 'ডেমো প্রোফাইল',
  'Expertise': 'দক্ষতা',
  'Experience': 'অভিজ্ঞতা',
  'Location': 'অবস্থান',
  'Languages': 'ভাষা',
  'Mode': 'পরামর্শের মাধ্যম',
  'years (sample)': 'বছর (নমুনা)',
  'per 30-minute session': 'প্রতি ৩০ মিনিটের সেশন',
  'Illustrative prototype fee only; not a real quote.': 'শুধু প্রোটোটাইপের উদাহরণমূলক ফি; বাস্তব ফি নয়।',
  'Added to compare': 'তুলনায় যোগ হয়েছে',
  'Compare profile': 'প্রোফাইল তুলনা করুন',
  'Status:': 'অবস্থা:',
  'demo unverified': 'ডেমো—যাচাই করা হয়নি',
  'Compare selected sample profiles': 'নির্বাচিত নমুনা প্রোফাইল তুলনা করুন',
  'Clear': 'মুছুন',
  'sample years': 'বছরের নমুনা অভিজ্ঞতা',
  'LEGAL ISSUE NAVIGATOR': 'আইনি সমস্যা নির্দেশিকা',
  'Start with the right documents': 'প্রয়োজনীয় নথি দিয়ে শুরু করুন',
  'Preparation aid, not legal assessment': 'প্রস্তুতিতে সহায়তা; আইনি মূল্যায়ন নয়',
  'Rent and tenancy': 'বাড়িভাড়া ও ভাড়াটিয়া',
  'Family matters': 'পারিবারিক বিষয়',
  'Land and property': 'জমি ও সম্পত্তি',
  'Employment matters': 'চাকরি ও কর্মসংস্থান',
  'Business and contracts': 'ব্যবসা ও চুক্তি',
  'Collect the rental agreement, payment receipts, written notices and key dates. The current legal corpus covers selected lease provisions only; this guide is an organiser, not a legal conclusion.': 'ভাড়ার চুক্তি, ভাড়া পরিশোধের রসিদ, লিখিত নোটিশ এবং গুরুত্বপূর্ণ তারিখ সংগ্রহ করুন। বর্তমান আইনি তথ্যভান্ডারে শুধু ভাড়াসংক্রান্ত কিছু ধারা রয়েছে; এই নির্দেশিকা কাগজপত্র গুছিয়ে নিতে সাহায্য করে, আইনি সিদ্ধান্ত দেয় না।',
  'Family matters may depend on applicable personal law and the facts. Collect relevant certificates, notices and dates, then seek advice from a qualified lawyer.': 'পারিবারিক বিষয় প্রযোজ্য ব্যক্তিগত আইন ও ঘটনার ওপর নির্ভর করতে পারে। প্রাসঙ্গিক সনদ, নোটিশ ও তারিখ সংগ্রহ করে যোগ্য আইনজীবীর পরামর্শ নিন।',
  'Keep copies of deeds, khatian/record information, mutation and tax receipts for professional review. Do not rely on a single photocopy or verbal statement.': 'দলিল, খতিয়ান/রেকর্ড, নামজারি এবং ভূমি করের রসিদের কপি পেশাদার পর্যালোচনার জন্য রাখুন। শুধু একটি ফটোকপি বা মৌখিক বক্তব্যের ওপর নির্ভর করবেন না।',
  'Preserve your appointment letter, payslips, attendance records and written communications. Deadlines and remedies depend on the applicable law and facts.': 'নিয়োগপত্র, বেতন স্লিপ, হাজিরার রেকর্ড এবং লিখিত যোগাযোগ সংরক্ষণ করুন। সময়সীমা ও প্রতিকার প্রযোজ্য আইন এবং ঘটনার ওপর নির্ভর করে।',
  'Keep the signed contract and every amendment, invoice, payment proof and relevant communication. Do not sign an unclear document under pressure.': 'স্বাক্ষরিত চুক্তি, প্রতিটি সংশোধনী, ইনভয়েস, পেমেন্টের প্রমাণ এবং প্রাসঙ্গিক যোগাযোগ সংরক্ষণ করুন। চাপের মুখে অস্পষ্ট কোনো নথিতে স্বাক্ষর করবেন না।',
  'Written rental agreement': 'লিখিত ভাড়ার চুক্তি',
  'Rent receipts or payment records': 'ভাড়ার রসিদ বা পেমেন্ট রেকর্ড',
  'Notices and messages with dates': 'তারিখসহ নোটিশ ও বার্তা',
  'Landlord/tenant names and property address': 'বাড়িওয়ালা/ভাড়াটিয়ার নাম ও সম্পত্তির ঠিকানা',
  'Marriage or relevant civil documents': 'বিয়ের সনদ বা প্রাসঙ্গিক নাগরিক নথি',
  'Any notice or court document': 'যেকোনো নোটিশ বা আদালতের নথি',
  'Important dates and event timeline': 'গুরুত্বপূর্ণ তারিখ ও ঘটনার সময়রেখা',
  'Questions about children or financial support': 'সন্তান বা আর্থিক সহায়তা সম্পর্কিত প্রশ্ন',
  'Deed and registration details': 'দলিল ও নিবন্ধনের তথ্য',
  'Khatian / record-of-rights information': 'খতিয়ান / স্বত্বলিপির তথ্য',
  'Mutation and land tax receipts': 'নামজারি ও ভূমি করের রসিদ',
  'Timeline of possession and disputes': 'দখল ও বিরোধের সময়রেখা',
  'Appointment letter and job terms': 'নিয়োগপত্র ও চাকরির শর্ত',
  'Payslips and attendance records': 'বেতন স্লিপ ও হাজিরার রেকর্ড',
  'Termination or warning letter': 'চাকরি অবসান বা সতর্কবার্তা',
  'Emails/messages and key dates': 'ইমেইল/বার্তা ও গুরুত্বপূর্ণ তারিখ',
  'Signed agreement and amendments': 'স্বাক্ষরিত চুক্তি ও সংশোধনী',
  'Invoices and payment records': 'ইনভয়েস ও পেমেন্ট রেকর্ড',
  'Company or trade documents': 'কোম্পানি বা ব্যবসার নথি',
  'Disputed clauses or obligations': 'বিতর্কিত ধারা বা দায়বদ্ধতা',
  'Documents and details to organise': 'যে নথি ও তথ্য গুছিয়ে রাখবেন',
  'PRIVACY CONTROLS': 'গোপনীয়তা নিয়ন্ত্রণ',
  'My private question history': 'আমার ব্যক্তিগত প্রশ্নের ইতিহাস',
  'Account-owned records': 'শুধু অ্যাকাউন্টের মালিকের রেকর্ড',
  'History is available only after sign-in. The backend filters every history request by the authenticated user ID. Admins do not have a general endpoint to view private user history. The access token stays in React memory for this browser session and is not written to local storage.': 'লগইন করার পরই ইতিহাস দেখা যায়। Backend প্রতিটি অনুরোধে লগইন করা ব্যবহারকারীর ID অনুযায়ী তথ্য ফিল্টার করে। অ্যাডমিনের ব্যক্তিগত ব্যবহারকারীর ইতিহাস দেখার সাধারণ কোনো endpoint নেই। Access token শুধু এই browser session-এর React memory-তে থাকে; local storage-এ রাখা হয় না।',
  'Sign in to view your private question history.': 'আপনার ব্যক্তিগত প্রশ্নের ইতিহাস দেখতে লগইন করুন।',
  'Refresh': 'রিফ্রেশ',
  'Delete all': 'সব মুছুন',
  'No saved questions yet. Ask a question while signed in to save it here.': 'এখনো কোনো প্রশ্ন সংরক্ষণ করা হয়নি। লগইন করে প্রশ্ন করলে এখানে সংরক্ষিত হবে।',
  'Delete': 'মুছুন',
  'ADMINISTRATION': 'অ্যাডমিন ব্যবস্থাপনা',
  'Legal source management': 'আইনি তথ্যসূত্র ব্যবস্থাপনা',
  'Administrator account required': 'অ্যাডমিন অ্যাকাউন্ট প্রয়োজন',
  'This panel manages supplementary source records stored in the database. The original bundled demo corpus remains a read-only seed file. Only an account provisioned with ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env can use these controls.': 'এই প্যানেল ডেটাবেজে সংরক্ষিত অতিরিক্ত তথ্যসূত্র পরিচালনা করে। মূল ডেমো তথ্যভান্ডারের seed file শুধু পড়া যায়, পরিবর্তন করা যায় না। backend/.env-এ ADMIN_EMAIL ও ADMIN_PASSWORD দিয়ে তৈরি অ্যাকাউন্টই এই নিয়ন্ত্রণগুলো ব্যবহার করতে পারবে।',
  'Act / source title': 'আইন / তথ্যসূত্রের শিরোনাম',
  'Act number': 'আইনের নম্বর',
  'Section / clause': 'ধারা / উপধারা',
  'Section title': 'ধারার শিরোনাম',
  'Source URL': 'তথ্যসূত্রের URL',
  'Publisher': 'প্রকাশক',
  'Accessed on': 'দেখার তারিখ',
  'Keywords (comma separated)': 'কীওয়ার্ড (কমা দিয়ে আলাদা করুন)',
  'lease, notice, tenant': 'ভাড়া, নোটিশ, ভাড়াটিয়া',
  'Source excerpt': 'তথ্যসূত্রের উদ্ধৃত অংশ',
  'Plain-language note (English)': 'সহজ ভাষায় ব্যাখ্যা (English)',
  'Plain-language note (Bangla)': 'সহজ ভাষায় ব্যাখ্যা (বাংলা)',
  'New supplementary source entry': 'নতুন অতিরিক্ত তথ্যসূত্র',
  'Saving...': 'সংরক্ষণ হচ্ছে...',
  'Update source': 'তথ্যসূত্র হালনাগাদ করুন',
  'Add source': 'তথ্যসূত্র যোগ করুন',
  'Cancel edit': 'সম্পাদনা বাতিল করুন',
  'Managed supplementary sources': 'পরিচালিত অতিরিক্ত তথ্যসূত্র',
  'Edit': 'সম্পাদনা',
  'Deactivate': 'নিষ্ক্রিয় করুন',
  'No administrator-added sources yet.': 'অ্যাডমিনের যোগ করা কোনো তথ্যসূত্র এখনো নেই।',
  'LEGAL GLOSSARY': 'আইনি শব্দকোষ',
  'Understand common legal terms': 'প্রচলিত আইনি শব্দের অর্থ বুঝুন',
  'Plain-language learning aid': 'সহজ ভাষায় শেখার সহায়িকা',
  'Search a legal term…': 'আইনি শব্দ খুঁজুন…',
  'No matching term found.': 'মিলে এমন কোনো শব্দ পাওয়া যায়নি।',
  'of': 'এর মধ্যে',
  'prepared': 'টি প্রস্তুত',
  'grounded_prototype': 'তথ্যসূত্র-ভিত্তিক প্রোটোটাইপ',
  'insufficient_source': 'যথেষ্ট তথ্যসূত্র নেই',
  'keyword_overlap': 'কীওয়ার্ড মিল',
  'The answer follows the language of your question. Original legal excerpts and uploaded document text are kept in their source language.': 'উত্তরের ভাষা আপনার প্রশ্নের ভাষা অনুসরণ করে। আইনের মূল উদ্ধৃতি এবং আপলোড করা নথির লেখা তাদের মূল ভাষাতেই রাখা হয়।',
  'Legal Copilot · Academic prototype v0.6': 'Legal Copilot · একাডেমিক প্রোটোটাইপ v0.6',
  'CONSULTATION PREPARATION': 'আইনজীবীর সঙ্গে পরামর্শের প্রস্তুতি',
  'Before you meet a lawyer': 'আইনজীবীর সঙ্গে দেখা করার আগে',
  'Tick off what you have prepared': 'যা প্রস্তুত করেছেন তাতে টিক দিন',
  'Use this list to prepare for a conversation. It does not replace advice or a lawyer’s document review.': 'আলোচনার প্রস্তুতির জন্য এই তালিকা ব্যবহার করুন। এটি আইনজীবীর পরামর্শ বা নথি পর্যালোচনার বিকল্প নয়।',
  'Write a short timeline with dates and places.': 'তারিখ ও স্থানসহ সংক্ষিপ্ত সময়রেখা লিখে রাখুন।',
  'Bring original documents and keep a separate copy set.': 'মূল নথি সঙ্গে আনুন এবং আলাদা একটি কপি সেট রাখুন।',
  'Arrange messages, emails, receipts and notices by date.': 'বার্তা, ইমেইল, রসিদ ও নোটিশ তারিখ অনুযায়ী সাজান।',
  'Write down what outcome you are seeking.': 'আপনি কী ফলাফল চান তা লিখে রাখুন।',
  'Ask about the lawyer’s relevant experience and professional status.': 'আইনজীবীর সংশ্লিষ্ট অভিজ্ঞতা ও পেশাগত অবস্থান সম্পর্কে জিজ্ঞেস করুন।',
  'Ask the exact fee, session length, extra charges and payment terms.': 'সঠিক ফি, সেশনের সময়, অতিরিক্ত চার্জ ও পেমেন্টের শর্ত জেনে নিন।',
  'Ask about possible next steps, risks and expected timelines.': 'সম্ভাব্য পরবর্তী পদক্ষেপ, ঝুঁকি ও সময়সীমা সম্পর্কে জিজ্ঞেস করুন।',
  'Do not share passwords, OTPs or unnecessary sensitive information.': 'পাসওয়ার্ড, OTP বা অপ্রয়োজনীয় সংবেদনশীল তথ্য শেয়ার করবেন না।',
  'Information support only · Not legal advice · Demo lawyer data only': 'শুধু তথ্যভিত্তিক সহায়তা · আইনি পরামর্শ নয় · আইনজীবীর তথ্য ডেমো',
  'Affidavit': 'হলফনামা (Affidavit)',
  'A written statement of facts sworn or affirmed before an authorised person.': 'কোনো অনুমোদিত ব্যক্তির সামনে শপথ বা দৃঢ় ঘোষণা দিয়ে দেওয়া ঘটনার লিখিত বিবৃতি।',
  'Bail': 'জামিন (Bail)',
  'A legal arrangement allowing an accused person to remain out of custody subject to conditions while proceedings continue.': 'মামলার কার্যক্রম চলাকালে নির্দিষ্ট শর্তে অভিযুক্ত ব্যক্তিকে আটক না রেখে বাইরে থাকার আইনি ব্যবস্থা।',
  'Cause of action': 'মামলা করার কারণ (Cause of action)',
  'The facts that give a person a legal basis to bring a claim.': 'যে ঘটনা বা তথ্যের ভিত্তিতে একজন ব্যক্তি আইনি দাবি উত্থাপন করতে পারেন।',
  'Deed': 'দলিল (Deed)',
  'A formal legal document used to record or create certain rights or transactions.': 'নির্দিষ্ট অধিকার বা লেনদেন নথিভুক্ত বা সৃষ্টি করার আনুষ্ঠানিক আইনি দলিল।',
  'Jurisdiction': 'এখতিয়ার (Jurisdiction)',
  'The legal authority of a court or body to hear and decide a matter.': 'কোনো বিষয় শুনানি ও সিদ্ধান্ত দেওয়ার জন্য আদালত বা কর্তৃপক্ষের আইনগত ক্ষমতা।',
  'Mediation': 'মধ্যস্থতা (Mediation)',
  'A process where a neutral person helps parties try to reach an agreement.': 'একজন নিরপেক্ষ ব্যক্তি দুই পক্ষকে সমঝোতায় পৌঁছাতে সহায়তা করেন—এমন প্রক্রিয়া।',
  'Plaintiff': 'বাদী (Plaintiff)',
  'The person who starts a civil case by filing a claim.': 'যিনি দাবি দায়ের করে দেওয়ানি মামলা শুরু করেন।',
  'Respondent': 'প্রতিবাদী / প্রতিপক্ষ (Respondent)',
  'The person or party required to respond to an application or proceeding.': 'যে ব্যক্তি বা পক্ষকে কোনো আবেদন বা কার্যধারার জবাব দিতে হয়।',
  'Tenant': 'ভাড়াটিয়া (Tenant)',
  'A person who occupies or rents property under an arrangement with a landlord.': 'বাড়িওয়ালার সঙ্গে চুক্তি বা ব্যবস্থার ভিত্তিতে কোনো সম্পত্তি ভাড়া নিয়ে বসবাস বা ব্যবহার করেন যিনি।',
  'Affirmation': 'শপথের পরিবর্তে দৃঢ় ঘোষণা (Affirmation)',
  'A solemn declaration made instead of taking an oath.': 'শপথ গ্রহণের পরিবর্তে করা আনুষ্ঠানিক ও দৃঢ় ঘোষণা।',
  'Could not connect. Make sure FastAPI is running on http://127.0.0.1:8000.': 'সংযোগ করা যায়নি। http://127.0.0.1:8000 ঠিকানায় FastAPI চালু আছে কি না নিশ্চিত করুন।',
  'The backend has not been checked yet.': 'এখনো Backend পরীক্ষা করা হয়নি।',
  'Backend connection successful.': 'Backend সংযোগ সফল হয়েছে।',
  'Registration failed.': 'অ্যাকাউন্ট তৈরি করা যায়নি।',
  'Sign in failed.': 'লগইন করা যায়নি।',
  'Could not authenticate.': 'অ্যাকাউন্ট যাচাই করা যায়নি।',
  'This account does not have administrator access. Use User sign-in or contact the project administrator.': 'এই অ্যাকাউন্টে অ্যাডমিন প্রবেশাধিকার নেই। ব্যবহারকারী হিসেবে লগইন করুন অথবা প্রজেক্ট অ্যাডমিনের সঙ্গে যোগাযোগ করুন।',
  'This is an administrator account. Choose Admin sign-in.': 'এটি অ্যাডমিন অ্যাকাউন্ট। Admin লগইন নির্বাচন করুন।',
  'Sign in first to use the private document assistant.': 'ব্যক্তিগত নথি সহায়ক ব্যবহার করতে আগে লগইন করুন।',
  'Choose a PDF, DOCX or TXT file first.': 'প্রথমে PDF, DOCX অথবা TXT ফাইল নির্বাচন করুন।',
  'Document analysis failed.': 'নথি বিশ্লেষণ করা যায়নি।',
  'Could not analyse this document.': 'এই নথি বিশ্লেষণ করা যায়নি।',
  'Could not load managed legal sources.': 'পরিচালিত আইনি তথ্যসূত্র লোড করা যায়নি।',
  'Could not save this source.': 'তথ্যসূত্র সংরক্ষণ করা যায়নি।',
  'Could not remove this source.': 'তথ্যসূত্র সরানো যায়নি।',
  'Source updated.': 'তথ্যসূত্র হালনাগাদ হয়েছে।',
  'Source added to the supplementary corpus.': 'অতিরিক্ত তথ্যভান্ডারে তথ্যসূত্র যোগ হয়েছে।',
  'Source removed from the active corpus.': 'সক্রিয় তথ্যভান্ডার থেকে তথ্যসূত্র সরানো হয়েছে।',
  'Please enter a question with at least 5 characters.': 'কমপক্ষে ৫ অক্ষরের একটি প্রশ্ন লিখুন।',
  'The request could not be completed.': 'অনুরোধটি সম্পন্ন করা যায়নি।',
  'Saved to your private account history.': 'আপনার ব্যক্তিগত ইতিহাসে সংরক্ষণ করা হয়েছে।',
  'Answer shown, but private history could not be saved.': 'উত্তর দেখানো হয়েছে, তবে ব্যক্তিগত ইতিহাসে সংরক্ষণ করা যায়নি।',
  'Sign in to save this question. This answer has not been saved.': 'প্রশ্ন সংরক্ষণ করতে লগইন করুন। এই উত্তরটি সংরক্ষণ করা হয়নি।',
  'Could not send the question.': 'প্রশ্ন পাঠানো যায়নি।',
  'Delete this saved question from your account history?': 'আপনার অ্যাকাউন্টের ইতিহাস থেকে এই সংরক্ষিত প্রশ্নটি মুছবেন?',
  'Could not delete this history item.': 'ইতিহাসের এই তথ্যটি মুছতে পারেনি।',
  'Delete all your saved question history? This cannot be undone.': 'আপনার সংরক্ষিত সব প্রশ্ন মুছে ফেলবেন? এটি আর ফিরিয়ে আনা যাবে না।',
  'Could not delete your history.': 'আপনার ইতিহাস মুছতে পারেনি।',
  'Your saved question history has been deleted.': 'আপনার সংরক্ষিত প্রশ্নের ইতিহাস মুছে ফেলা হয়েছে।',
  'Could not load directory.': 'আইনজীবীর তালিকা লোড করা যায়নি।',
  'Remove this administrator-added source from the active corpus?': 'অ্যাডমিনের যোগ করা এই তথ্যসূত্র সক্রিয় তথ্যভান্ডার থেকে সরাবেন?',
  'Could not load your private history.': 'আপনার ব্যক্তিগত ইতিহাস লোড করা যায়নি।',
  'Session expired. Please sign in again.': 'সেশনের মেয়াদ শেষ। আবার লগইন করুন।',
  'No sample profile matches these filters.': 'এই ফিল্টারে কোনো নমুনা প্রোফাইল মেলেনি।',
  'Sample court information': 'আদালত-সংক্রান্ত নমুনা তথ্য',
  'Fictional demonstration profile for testing directory filters and profile layouts. Not a real lawyer.': 'তালিকার ফিল্টার ও প্রোফাইলের নকশা পরীক্ষার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Fictional demonstration profile for testing property-law search. Not a real lawyer.': 'সম্পত্তি আইন দিয়ে খোঁজ পরীক্ষা করার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Fictional demonstration profile for testing business-law filters. Not a real lawyer.': 'ব্যবসায়িক আইন দিয়ে ফিল্টার পরীক্ষা করার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Fictional demonstration profile for testing criminal-law filters. Not a real lawyer.': 'ফৌজদারি আইন দিয়ে ফিল্টার পরীক্ষা করার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Fictional demonstration profile for testing employment-law filters. Not a real lawyer.': 'চাকরি ও শ্রম আইন দিয়ে ফিল্টার পরীক্ষা করার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Fictional demonstration profile for testing civil-law filters. Not a real lawyer.': 'দেওয়ানি আইন দিয়ে ফিল্টার পরীক্ষা করার জন্য কাল্পনিক ডেমো প্রোফাইল। এটি বাস্তব আইনজীবী নন।',
  'Sample profile · Family and personal matters': 'নমুনা প্রোফাইল · পারিবারিক ও ব্যক্তিগত বিষয়',
  'Sample profile · Land and property matters': 'নমুনা প্রোফাইল · জমি ও সম্পত্তির বিষয়',
  'Sample profile · Business and contracts': 'নমুনা প্রোফাইল · ব্যবসা ও চুক্তি',
  'Sample profile · Criminal-law matters': 'নমুনা প্রোফাইল · ফৌজদারি আইনের বিষয়',
  'Sample profile · Employment matters': 'নমুনা প্রোফাইল · চাকরি ও কর্মসংস্থানের বিষয়',
  'Sample profile · Consumer and civil matters': 'নমুনা প্রোফাইল · ভোক্তা অধিকার ও দেওয়ানি বিষয়',
  'Family Law, Mediation, Personal Matters': 'পারিবারিক আইন, মধ্যস্থতা, ব্যক্তিগত বিষয়',
  'Property Law, Land Disputes, Tenancy': 'সম্পত্তি আইন, জমি বিরোধ, ভাড়া',
  'Company Law, Contracts, Commercial Disputes': 'কোম্পানি আইন, চুক্তি, বাণিজ্যিক বিরোধ',
  'Criminal Law, Bail, Legal Procedure': 'ফৌজদারি আইন, জামিন, আইনি প্রক্রিয়া',
  'Employment Law, Labour Disputes, Contracts': 'চাকরি ও শ্রম আইন, শ্রম বিরোধ, চুক্তি',
  'Consumer Rights, Civil Litigation, Mediation': 'ভোক্তা অধিকার, দেওয়ানি মামলা, মধ্যস্থতা',
  'Bangla, English': 'বাংলা, ইংরেজি',
  'Bangla': 'বাংলা',
  'Online, In-person': 'অনলাইন, সরাসরি',
  'Online': 'অনলাইন',
  'In-person': 'সরাসরি',
  'No matching term found.': 'মিলে এমন কোনো শব্দ পাওয়া যায়নি।',

  'Choose interface language': 'ইন্টারফেসের ভাষা নির্বাচন করুন',
  'Expertise filter': 'দক্ষতা অনুযায়ী ফিল্টার',
  'District filter': 'জেলা অনুযায়ী ফিল্টার',
  'Search legal glossary': 'আইনি শব্দকোষে খুঁজুন',
  'user': 'ব্যবহারকারী',
  'admin': 'অ্যাডমিন',
  '✓ Added to compare': '✓ তুলনায় যোগ হয়েছে',
  '＋ Compare profile': '＋ প্রোফাইল তুলনা করুন',
  'Compare selected sample profiles (': 'নির্বাচিত নমুনা প্রোফাইল তুলনা করুন (',
  '/3)': '/৩)',
  'This is general legal information for learning, not legal advice. The source text and its current applicability should be checked with a qualified legal professional.': 'এটি শেখার উদ্দেশ্যে দেওয়া সাধারণ আইনি তথ্য, আইনি পরামর্শ নয়। মূল আইনের লেখা এবং বর্তমানে এর প্রযোজ্যতা যোগ্য আইন পেশাজীবীর মাধ্যমে যাচাই করুন।',
  'The knowledge base is a small demonstration corpus, not a complete Bangladesh legal database.': 'এই তথ্যভান্ডারটি ছোট একটি ডেমো সংগ্রহ, বাংলাদেশের সব আইনের পূর্ণাঙ্গ ডেটাবেজ নয়।',
  'The system uses keyword retrieval, not embedding/vector search.': 'সিস্টেমটি keyword matching ব্যবহার করে; embedding/vector search ব্যবহার করে না।',
  'No LLM-generated answer is used in this prototype.': 'এই প্রোটোটাইপে LLM দিয়ে উত্তর তৈরি করা হয় না।',
  'This demonstration uses simple keyword retrieval, not embedding/vector search.': 'এই ডেমোতে embedding/vector search নয়, সাধারণ keyword matching ব্যবহার করা হয়।',
  'The answer consists of curated plain-language notes attached to retrieved passages; an LLM answer-generation component is not integrated.': 'উত্তরটি খুঁজে পাওয়া আইনি অংশের সঙ্গে যুক্ত সংরক্ষিত সহজ ভাষার ব্যাখ্যা দিয়ে তৈরি; LLM-ভিত্তিক উত্তর তৈরির ব্যবস্থা যুক্ত করা হয়নি।',
  'The knowledge base covers selected lease provisions only, not all Bangladesh laws or all tenancy issues.': 'তথ্যভান্ডারে শুধু ভাড়াসংক্রান্ত কিছু নির্বাচিত ধারা রয়েছে; বাংলাদেশের সব আইন বা ভাড়াটিয়া-সংক্রান্ত সব বিষয় নেই।',
  'Bangla question matching and responses use a small curated vocabulary and stored Bangla notes; this is not machine translation or an LLM.': 'বাংলা প্রশ্ন মেলানো ও উত্তর দেওয়ার জন্য সীমিত শব্দভান্ডার এবং সংরক্ষিত বাংলা ব্যাখ্যা ব্যবহার করা হয়; এটি machine translation বা LLM নয়।',
  'The application does not retain the upload after this request or save it to the database or permanent document storage. The multipart upload layer may use temporary spool storage while handling the request.': 'এই অনুরোধ শেষ হলে অ্যাপ আপলোড করা ফাইল ধরে রাখে না এবং ডেটাবেজ বা স্থায়ী স্টোরেজে সংরক্ষণ করে না। অনুরোধ প্রক্রিয়াকরণের সময় multipart upload ব্যবস্থা অস্থায়ী spool storage ব্যবহার করতে পারে।',
  'This is extractive text processing, not an AI-generated legal opinion.': 'এটি নথি থেকে লেখা বের করে প্রক্রিয়া করে; AI-তৈরি আইনি মতামত নয়।',
  'Flags are keyword-based review prompts, not findings that a clause is illegal or risky.': 'চিহ্নিত বিষয়গুলো keyword-ভিত্তিক পর্যালোচনার ইঙ্গিত; কোনো ধারা বেআইনি বা ঝুঁকিপূর্ণ—এমন সিদ্ধান্ত নয়।',
  'Scanned/image-only PDF OCR is not supported.': 'স্ক্যান করা বা শুধু ছবিযুক্ত PDF-এর OCR সমর্থিত নয়।',
  'Only the first 50 PDF pages and first 60,000 extracted characters are analysed.': 'PDF-এর প্রথম ৫০ পৃষ্ঠা এবং বের করা প্রথম ৬০,০০০ অক্ষর পর্যন্ত বিশ্লেষণ করা হয়।',
  'For academic demonstration only. Do not upload confidential client material. Ask a qualified lawyer to review the complete document.': 'শুধু একাডেমিক ডেমোর জন্য। গোপনীয় ক্লায়েন্ট নথি আপলোড করবেন না। সম্পূর্ণ নথি যোগ্য আইনজীবীকে দিয়ে পর্যালোচনা করান।',
  'This topic appears in the text. Review the complete clause, conditions and applicable law with a qualified professional.': 'এই বিষয়টি নথির লেখায় পাওয়া গেছে। সম্পূর্ণ ধারা, শর্ত এবং প্রযোজ্য আইন যোগ্য পেশাজীবীর সঙ্গে পর্যালোচনা করুন।',
  'Termination / notice': 'চুক্তি বাতিল / নোটিশ',
  'Payment / late fee': 'পেমেন্ট / বিলম্ব ফি',
  'Deposit / refund': 'জামানত / ফেরত',
  'Liability / indemnity': 'দায়বদ্ধতা / ক্ষতিপূরণ',
  'Renewal': 'চুক্তি নবায়ন',
  'Dispute resolution': 'বিরোধ নিষ্পত্তি',
  'Confidentiality / data': 'গোপনীয়তা / তথ্য',
  'Only PDF, DOCX and TXT files are supported.': 'শুধু PDF, DOCX এবং TXT ফাইল সমর্থিত।',
  'The uploaded file does not look like a valid PDF.': 'আপলোড করা ফাইলটি সঠিক PDF বলে মনে হচ্ছে না।',
  'Password-protected PDFs are not supported.': 'পাসওয়ার্ড-সুরক্ষিত PDF সমর্থিত নয়।',
  'The uploaded file does not look like a valid DOCX document.': 'আপলোড করা ফাইলটি সঠিক DOCX নথি বলে মনে হচ্ছে না।',
  'The file could not be read. Check the file format and try again.': 'ফাইলটি পড়া যায়নি। ফাইলের ফরম্যাট পরীক্ষা করে আবার চেষ্টা করুন।',
  'No selectable text was found. Scanned PDFs and image-only files need OCR, which this prototype does not include.': 'নির্বাচনযোগ্য কোনো লেখা পাওয়া যায়নি। স্ক্যান করা PDF বা শুধু ছবিযুক্ত ফাইল পড়তে OCR প্রয়োজন, যা এই প্রোটোটাইপে নেই।',
  'The uploaded file is empty.': 'আপলোড করা ফাইলটি খালি।',
  'File is too large. Maximum upload size is 5 MB.': 'ফাইলের আকার অনেক বড়। সর্বোচ্চ ৫ MB আপলোড করা যাবে।',
  'This file type is not supported.': 'এই ফাইলের ধরন সমর্থিত নয়।'

};

function translateText(value, language) {
  if (language !== 'bn' || typeof value !== 'string' || !value.trim()) return value;
  const leading = value.match(/^\s*/)?.[0] || '';
  const trailing = value.match(/\s*$/)?.[0] || '';
  const clean = value.trim();
  if (bnTranslations[clean]) return leading + bnTranslations[clean] + trailing;

  const prepared = clean.match(/^(\d+) of (\d+) prepared$/);
  if (prepared) return prepared[1] + 'টির মধ্যে ' + prepared[2] + 'টি প্রস্তুত';
  const sourceEditing = clean.match(/^Editing source #(\d+)\.$/);
  if (sourceEditing) return 'তথ্যসূত্র #' + sourceEditing[1] + ' সম্পাদনা হচ্ছে।';
  const resultStatus = clean.match(/^RESULT: ([A-Z_ ]+)$/);
  if (resultStatus) {
    const status = resultStatus[1].toLowerCase().replaceAll('_', ' ');
    return 'ফলাফল: ' + (status === 'grounded prototype' ? 'সংরক্ষিত তথ্যসূত্র-ভিত্তিক প্রোটোটাইপ' : status === 'insufficient source' ? 'যথেষ্ট তথ্যসূত্র নেই' : status);
  }
  const count = clean.match(/^(\d+) matching (profile|profiles)$/);
  if (count) return count[1] + 'টি প্রোফাইল পাওয়া গেছে';
  const years = clean.match(/^(\d+) years \(sample\)$/);
  if (years) return years[1] + ' বছর (নমুনা)';
  const sampleYears = clean.match(/^(\d+) sample years$/);
  if (sampleYears) return sampleYears[1] + ' বছরের নমুনা অভিজ্ঞতা';
  const extracted = clean.match(/^([\d,]+) extracted characters$/);
  if (extracted) return extracted[1] + 'টি অক্ষর বের করা হয়েছে';
  const noLawyer = clean.match(/^Could not find a lawyer matching "(.+)"\.$/);
  if (noLawyer) return 'এই নামে কোনো আইনজীবী পাওয়া যায়নি: "' + noLawyer[1] + '"।';
  return value;
}

function localizeNode(node, language) {
  if (typeof node === 'string') return translateText(node, language);
  if (Array.isArray(node)) return node.map((child) => localizeNode(child, language));
  if (!isValidElement(node)) return node;
  if (node.props?.['data-no-translate']) return node;

  const props = {};
  for (const key of ['placeholder', 'aria-label', 'title']) {
    if (typeof node.props?.[key] === 'string') props[key] = translateText(node.props[key], language);
  }
  if (Object.prototype.hasOwnProperty.call(node.props || {}, 'children')) {
    props.children = localizeNode(node.props.children, language);
  }
  return cloneElement(node, props);
}

function Localized({ children }) {
  const language = useContext(LanguageContext);
  return <>{localizeNode(children, language)}</>;
}

function LanguagePicker({ language, setLanguage }) {
  return (
    <div className="language-picker" role="group" aria-label={language === 'bn' ? 'ভাষা নির্বাচন করুন' : 'Choose interface language'}>
      <span>{language === 'bn' ? 'ভাষা' : 'Language'}</span>
      <button type="button" className={language === 'en' ? 'active' : ''} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
      <button type="button" className={language === 'bn' ? 'active' : ''} aria-pressed={language === 'bn'} onClick={() => setLanguage('bn')}>বাংলা</button>
    </div>
  );
}

const issueGuides = [
  { id: 'rent', title: 'Rent and tenancy', subtitle: 'ভাড়া, চুক্তি, নোটিশ', description: 'Collect the rental agreement, payment receipts, written notices and key dates. The current legal corpus covers selected lease provisions only; this guide is an organiser, not a legal conclusion.', items: ['Written rental agreement', 'Rent receipts or payment records', 'Notices and messages with dates', 'Landlord/tenant names and property address'] },
  { id: 'family', title: 'Family matters', subtitle: 'বিয়ে, তালাক, ভরণপোষণ', description: 'Family matters may depend on applicable personal law and the facts. Collect relevant certificates, notices and dates, then seek advice from a qualified lawyer.', items: ['Marriage or relevant civil documents', 'Any notice or court document', 'Important dates and event timeline', 'Questions about children or financial support'] },
  { id: 'land', title: 'Land and property', subtitle: 'জমি, দলিল, মালিকানা', description: 'Keep copies of deeds, khatian/record information, mutation and tax receipts for professional review. Do not rely on a single photocopy or verbal statement.', items: ['Deed and registration details', 'Khatian / record-of-rights information', 'Mutation and land tax receipts', 'Timeline of possession and disputes'] },
  { id: 'work', title: 'Employment matters', subtitle: 'চাকরি, বেতন, বরখাস্ত', description: 'Preserve your appointment letter, payslips, attendance records and written communications. Deadlines and remedies depend on the applicable law and facts.', items: ['Appointment letter and job terms', 'Payslips and attendance records', 'Termination or warning letter', 'Emails/messages and key dates'] },
  { id: 'business', title: 'Business and contracts', subtitle: 'চুক্তি, পার্টনারশিপ, পাওনা', description: 'Keep the signed contract and every amendment, invoice, payment proof and relevant communication. Do not sign an unclear document under pressure.', items: ['Signed agreement and amendments', 'Invoices and payment records', 'Company or trade documents', 'Disputed clauses or obligations'] },
];
const glossary = [
  ['Affidavit', 'A written statement of facts sworn or affirmed before an authorised person.'],
  ['Bail', 'A legal arrangement allowing an accused person to remain out of custody subject to conditions while proceedings continue.'],
  ['Cause of action', 'The facts that give a person a legal basis to bring a claim.'],
  ['Deed', 'A formal legal document used to record or create certain rights or transactions.'],
  ['Jurisdiction', 'The legal authority of a court or body to hear and decide a matter.'],
  ['Mediation', 'A process where a neutral person helps parties try to reach an agreement.'],
  ['Plaintiff', 'The person who starts a civil case by filing a claim.'],
  ['Respondent', 'The person or party required to respond to an application or proceeding.'],
  ['Tenant', 'A person who occupies or rents property under an arrangement with a landlord.'],
  ['Affirmation', 'A solemn declaration made instead of taking an oath.'],
];
const preparation = [
  'Write a short timeline with dates and places.',
  'Bring original documents and keep a separate copy set.',
  'Arrange messages, emails, receipts and notices by date.',
  'Write down what outcome you are seeking.',
  'Ask about the lawyer’s relevant experience and professional status.',
  'Ask the exact fee, session length, extra charges and payment terms.',
  'Ask about possible next steps, risks and expected timelines.',
  'Do not share passwords, OTPs or unnecessary sensitive information.',
];

function Heading({ kicker, title, note }) {
  return <div className="section-heading"><div><div className="section-kicker"><Localized>{kicker}</Localized></div><h2><Localized>{title}</Localized></h2></div>{note && <span className="section-note"><Localized>{note}</Localized></span>}</div>;
}
function Feature({ number, title, description, status }) {
  return <article className="feature-card"><div className="feature-topline"><span className="feature-number">{number}</span><span className="status-pill"><Localized>{status}</Localized></span></div><h3><Localized>{title}</Localized></h3><p><Localized>{description}</Localized></p></article>;
}

export default function App() {
  const [language, setLanguage] = useState(() => {
    try { return window.localStorage.getItem('legal-copilot-language') === 'bn' ? 'bn' : 'en'; }
    catch { return 'en'; }
  });
  useEffect(() => {
    try { window.localStorage.setItem('legal-copilot-language', language); } catch { /* Preference storage is optional. */ }
    document.documentElement.lang = language;
  }, [language]);

  const [connection, setConnection] = useState('not-checked');
  const [serverMessage, setServerMessage] = useState('The backend has not been checked yet.');
  const [checking, setChecking] = useState(false);
  const [question, setQuestion] = useState('');
  const [questionResult, setQuestionResult] = useState(null);
  const [questionError, setQuestionError] = useState('');
  const [submittingQuestion, setSubmittingQuestion] = useState(false);
  const [historySaveMessage, setHistorySaveMessage] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [loginRole, setLoginRole] = useState('user');
  const [activeSection, setActiveSection] = useState('overview');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [passwordResetStep, setPasswordResetStep] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [lawyers, setLawyers] = useState([]);
  const [lawyerLoading, setLawyerLoading] = useState(true);
  const [lawyerError, setLawyerError] = useState('');
  const [searchLawyer, setSearchLawyer] = useState('');
  const [expertiseFilter, setExpertiseFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [comparedLawyers, setComparedLawyers] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState('rent');
  const [glossarySearch, setGlossarySearch] = useState('');
  const [checkedPrepItems, setCheckedPrepItems] = useState([]);
  const [documentFile, setDocumentFile] = useState(null);
  const [documentResult, setDocumentResult] = useState(null);
  const [documentError, setDocumentError] = useState('');
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentInputKey, setDocumentInputKey] = useState(0);
  const [adminSources, setAdminSources] = useState([]);
  const [adminError, setAdminError] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [editingSourceId, setEditingSourceId] = useState(null);
  const [adminSourceForm, setAdminSourceForm] = useState({
    act_title: '', act_number: '', section: '', section_title: '',
    excerpt: '', plain_language_note: '', plain_language_note_bn: '',
    keywords: '', source_url: '', source_publisher: '', accessed_on: new Date().toISOString().slice(0, 10),
  });

  async function checkBackend() {
    setChecking(true); setConnection('checking'); setServerMessage('Connecting to the backend...');
    try {
      const response = await fetch(API + '/api/health');
      if (!response.ok) throw new Error('Server returned ' + response.status);
      const data = await response.json();
      setConnection('connected'); setServerMessage(data.message || 'Backend connection successful.');
    } catch {
      setConnection('error'); setServerMessage('Could not connect. Make sure FastAPI is running on http://127.0.0.1:8000.');
    } finally { setChecking(false); }
  }

  useEffect(() => {
    // Run the development health check automatically after a page refresh.
    checkBackend();
  }, []);

  async function loadHistory(token) {
    setHistoryError('');
    try {
      const response = await fetch(API + '/api/history', { headers: { Authorization: 'Bearer ' + token } });
      if (!response.ok) throw new Error(response.status === 401 ? 'Session expired. Please sign in again.' : 'Could not load your private history.');
      setHistory(await response.json());
    } catch (error) { setHistoryError(error.message); setHistory([]); }
  }
  useEffect(() => { if (authToken) loadHistory(authToken); else setHistory([]); }, [authToken]);

  async function submitAuth(event) {
    event.preventDefault(); setAuthError(''); setAuthBusy(true);
    try {
      if (authMode === 'register') {
        const registerResponse = await fetch(API + '/api/auth/register', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ full_name: fullName.trim(), email: email.trim(), password }),
        });
        const registerData = await registerResponse.json();
        if (!registerResponse.ok) throw new Error(registerData.detail || 'Registration failed.');
      }
      const loginResponse = await fetch(API + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const loginData = await loginResponse.json();
      if (!loginResponse.ok) throw new Error(loginData.detail || 'Sign in failed.');
      if (loginData.user.role !== loginRole) {
        throw new Error(loginRole === 'admin'
          ? 'This account does not have administrator access. Use User sign-in or contact the project administrator.'
          : 'This is an administrator account. Choose Admin sign-in.');
      }
      setAuthToken(loginData.access_token);
      setCurrentUser(loginData.user);
      setPassword('');
      setAuthMode('login');
      setActiveSection('overview');
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (error) { setAuthError(error.message || 'Could not authenticate.'); }
    finally { setAuthBusy(false); }
  }
  async function requestPasswordReset(event) {
    event.preventDefault(); setAuthError(''); setResetMessage(''); setResetBusy(true);
    try {
      const response = await fetch(API + '/api/auth/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not send the reset code.');
      setResetMessage(data.message || 'If an account exists, a reset code has been sent. Check your inbox and spam folder.');
      setPasswordResetStep('verify');
    } catch (error) {
      setAuthError(error.message || 'Could not send the reset code.');
    } finally { setResetBusy(false); }
  }

  async function verifyPasswordResetOtp(event) {
    event.preventDefault(); setAuthError(''); setResetMessage(''); setResetBusy(true);
    try {
      const response = await fetch(API + '/api/auth/verify-reset-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: resetOtp.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'The verification code could not be verified.');
      setResetToken(data.reset_token || '');
      setResetMessage(data.message || 'Email verified. You can now set a new password.');
      setPasswordResetStep('reset');
    } catch (error) {
      setAuthError(error.message || 'The verification code could not be verified.');
    } finally { setResetBusy(false); }
  }

  async function submitNewPassword(event) {
    event.preventDefault(); setAuthError(''); setResetMessage('');
    if (newPassword !== confirmNewPassword) {
      setAuthError('The new passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      const response = await fetch(API + '/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), reset_token: resetToken, new_password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not reset the password.');
      setPasswordResetStep('');
      setAuthMode('login');
      setPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResetOtp('');
      setResetToken('');
      setResetMessage(data.message || 'Password reset successfully. Sign in using your new password.');
    } catch (error) {
      setAuthError(error.message || 'Could not reset the password.');
    } finally { setResetBusy(false); }
  }

  function signOut() {
    setAuthToken('');
    setCurrentUser(null);
    setLoginRole('user');
    setAuthMode('login');
    setActiveSection('overview');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    // Clear account-scoped UI results so the next user never sees stale content.
    setQuestion('');
    setQuestionResult(null);
    setQuestionError('');
    setSubmittingQuestion(false);
    setHistory([]);
    setHistoryError('');
    setHistorySaveMessage('');
    setAdminSources([]);
    setAdminError('');
    setAdminMessage('');
    resetAdminSourceForm();
    setDocumentFile(null);
    setDocumentResult(null);
    setDocumentError('');
    setDocumentInputKey((value) => value + 1);
  }

  async function analyzeDocument(event) {
    event.preventDefault();
    setDocumentError('');
    setDocumentResult(null);
    if (!authToken) { setDocumentError('Sign in first to use the private document assistant.'); return; }
    if (!documentFile) { setDocumentError('Choose a PDF, DOCX or TXT file first.'); return; }
    setDocumentBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', documentFile);
      const response = await fetch(API + '/api/documents/analyze', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + authToken },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Document analysis failed.');
      setDocumentResult(data);
    } catch (error) {
      setDocumentError(error.message || 'Could not analyse this document.');
    } finally {
      setDocumentBusy(false);
    }
  }

  async function loadAdminSources(token = authToken) {
    if (!token) return;
    setAdminError('');
    try {
      const response = await fetch(API + '/api/admin/sources', {
        headers: { Authorization: 'Bearer ' + token },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not load managed legal sources.');
      setAdminSources(data);
    } catch (error) {
      setAdminError(error.message || 'Could not load managed legal sources.');
    }
  }

  useEffect(() => {
    if (authToken && currentUser?.role === 'admin') loadAdminSources(authToken);
    else setAdminSources([]);
  }, [authToken, currentUser]);

  function resetAdminSourceForm() {
    setEditingSourceId(null);
    setAdminSourceForm({
      act_title: '', act_number: '', section: '', section_title: '',
      excerpt: '', plain_language_note: '', plain_language_note_bn: '',
      keywords: '', source_url: '', source_publisher: '', accessed_on: new Date().toISOString().slice(0, 10),
    });
  }

  async function saveAdminSource(event) {
    event.preventDefault();
    setAdminBusy(true); setAdminError(''); setAdminMessage('');
    const payload = {
      ...adminSourceForm,
      keywords: adminSourceForm.keywords.split(',').map((item) => item.trim()).filter(Boolean),
    };
    try {
      const url = API + (editingSourceId ? '/api/admin/sources/' + editingSourceId : '/api/admin/sources');
      const response = await fetch(url, {
        method: editingSourceId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken },
        body: JSON.stringify(payload),
      });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.detail || 'Could not save this source.');
      const wasEditing = Boolean(editingSourceId);
      resetAdminSourceForm();
      setAdminMessage(wasEditing ? 'Source updated.' : 'Source added to the supplementary corpus.');
      await loadAdminSources(authToken);
    } catch (error) {
      setAdminError(error.message || 'Could not save this source.');
    } finally {
      setAdminBusy(false);
    }
  }

  function editAdminSource(source) {
    setEditingSourceId(source.id);
    setAdminSourceForm({
      act_title: source.act_title || '', act_number: source.act_number || '',
      section: source.section || '', section_title: source.section_title || '',
      excerpt: source.excerpt || '', plain_language_note: source.plain_language_note || '',
      plain_language_note_bn: source.plain_language_note_bn || '',
      keywords: (source.keywords || []).join(', '), source_url: source.source_url || '',
      source_publisher: source.source_publisher || '', accessed_on: source.accessed_on || '',
    });
    setAdminMessage('Editing source #' + source.id + '.');
  }

  async function deleteAdminSource(sourceId) {
    if (!window.confirm('Remove this administrator-added source from the active corpus?')) return;
    setAdminError(''); setAdminMessage('');
    try {
      const response = await fetch(API + '/api/admin/sources/' + sourceId, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + authToken },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Could not remove this source.');
      }
      setAdminMessage('Source removed from the active corpus.');
      await loadAdminSources(authToken);
    } catch (error) {
      setAdminError(error.message || 'Could not remove this source.');
    }
  }

  async function submitQuestion(event) {
    event.preventDefault(); setQuestionError(''); setQuestionResult(null); setHistorySaveMessage('');
    const cleaned = question.trim();
    if (cleaned.length < 5) { setQuestionError('Please enter a question with at least 5 characters.'); return; }
    setSubmittingQuestion(true);
    try {
      const response = await fetch(API + '/api/questions/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ question: cleaned }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'The request could not be completed.');
      setQuestionResult(data);
      if (authToken) {
        try {
          const saved = await fetch(API + '/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken },
            body: JSON.stringify({ question: cleaned, answer_summary: (data.answer || data.message || '').slice(0, 4000), result_status: data.status || 'unknown' }),
          });
          if (saved.ok) { setHistorySaveMessage('Saved to your private account history.'); await loadHistory(authToken); }
          else { const err = await saved.json(); setHistorySaveMessage(err.detail || 'Answer shown, but private history could not be saved.'); }
        } catch { setHistorySaveMessage('Answer shown, but private history could not be saved.'); }
      } else setHistorySaveMessage('Sign in to save this question. This answer has not been saved.');
    } catch (error) { setQuestionError(error.message || 'Could not send the question.'); }
    finally { setSubmittingQuestion(false); }
  }

  async function deleteHistoryItem(itemId) {
    if (!window.confirm('Delete this saved question from your account history?')) return;
    try {
      const response = await fetch(API + '/api/history/' + itemId, { method: 'DELETE', headers: { Authorization: 'Bearer ' + authToken } });
      if (!response.ok) throw new Error('Could not delete this history item.');
      setHistory((items) => items.filter((item) => item.id !== itemId));
    } catch (error) { setHistoryError(error.message); }
  }
  async function deleteAllHistory() {
    if (!window.confirm('Delete all your saved question history? This cannot be undone.')) return;
    try {
      const response = await fetch(API + '/api/history', { method: 'DELETE', headers: { Authorization: 'Bearer ' + authToken } });
      if (!response.ok) throw new Error('Could not delete your history.');
      setHistory([]); setHistorySaveMessage('Your saved question history has been deleted.');
    } catch (error) { setHistoryError(error.message); }
  }

  function resetLawyerFilters() {
    setSearchLawyer('');
    setExpertiseFilter('');
    setDistrictFilter('');
    setModeFilter('');
    setMaxFee('');
    setComparedLawyers([]);
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (searchLawyer.trim()) params.set('q', searchLawyer.trim());
    if (expertiseFilter) params.set('expertise', expertiseFilter);
    if (districtFilter) params.set('district', districtFilter);
    if (modeFilter) params.set('mode', modeFilter);
    if (maxFee !== '') params.set('max_fee', maxFee);
    setLawyerLoading(true); setLawyerError('');
    fetch(API + '/api/lawyers?' + params.toString(), { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Could not load directory.');
        setLawyers(data);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setLawyerError(error.message || 'Could not load directory.');
          setLawyers([]);
        }
      })
      .finally(() => {
        // An older aborted request must not hide the loading state of a newer search.
        if (!controller.signal.aborted) setLawyerLoading(false);
      });
    return () => controller.abort();
  }, [searchLawyer, expertiseFilter, districtFilter, modeFilter, maxFee]);

  useEffect(() => {
    if (!currentUser || !authToken) return undefined;
    const sectionIds = ['overview', 'ask', 'documents', 'lawyers', 'navigator', 'history', 'admin', 'glossary', 'consultation'];
    const updateActiveSection = () => {
      let current = 'overview';
      sectionIds.forEach((id) => {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= 170) current = id;
      });
      setActiveSection(current);
    };
    const updateFromHash = () => {
      const id = window.location.hash.replace(/^#/, '');
      if (sectionIds.includes(id)) setActiveSection(id);
    };
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('hashchange', updateFromHash);
    updateFromHash();
    updateActiveSection();
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('hashchange', updateFromHash);
    };
  }, [currentUser, authToken]);

  function navClass(section) {
    return 'nav-link' + (activeSection === section ? ' active' : '');
  }

  const sectionTitles = {
    overview: 'Overview', ask: 'Ask in English / বাংলা', 'ai-chat': 'AI Legal Chatbot', documents: 'Document assistant',
    lawyers: 'Find a lawyer', navigator: 'Issue navigator', history: 'My private history',
    admin: 'Admin panel', glossary: 'Legal glossary', consultation: 'Consultation prep',
  };
  const activeSectionTitle = sectionTitles[activeSection] || 'Overview';

  function toggleCompare(lawyer) {
    setComparedLawyers((items) => items.some((item) => item.id === lawyer.id)
      ? items.filter((item) => item.id !== lawyer.id)
      : items.length < 3 ? [...items, lawyer] : items);
  }
  const chosenIssue = issueGuides.find((issue) => issue.id === selectedIssue) || issueGuides[0];
  const filteredGlossary = glossary.filter((item) => {
    const searchableText = item.concat(item.map((value) => translateText(value, language))).join(' ').toLowerCase();
    return searchableText.includes(glossarySearch.toLowerCase());
  });

  if (!currentUser || !authToken) {
    return (
      <LanguageContext.Provider value={language}>
      <Localized>
      <div className="auth-gate" lang={language} data-language={language}>
        <div className="auth-gate-shell">
          <section className="auth-gate-brand-panel">
            <div>
              <div className="auth-gate-brand-lockup">
                <div className="brand-mark">LC</div>
                <div><div className="brand-name">Legal Copilot</div><div className="brand-caption">LEGAL INFORMATION ASSISTANT</div></div>
              </div>
              <div className="auth-gate-eyebrow">BANGLADESH-FOCUSED LEGAL INFORMATION</div>
              <h1>Clarity begins with <span>the right information.</span></h1>
              <p className="auth-gate-intro">Sign in to your workspace to explore selected legal materials, review documents and prepare for a professional consultation.</p>
            </div>
            <div className="auth-gate-footnote">
              <strong>Academic prototype v0.6</strong>
              <span>Information support only · Not legal advice · Fictional demo lawyer profiles</span>
            </div>
          </section>

          <section className="auth-gate-card" aria-labelledby="auth-gate-title">
            <LanguagePicker language={language} setLanguage={setLanguage} />
            <div className="auth-gate-card-heading">
              <div className="section-kicker">SECURE WORKSPACE ACCESS</div>
              <h2 id="auth-gate-title">{passwordResetStep ? 'Account recovery' : 'Welcome back'}</h2>
              <p>{passwordResetStep ? 'Follow the steps below to verify your email and set a new password.' : 'Choose your account type to continue.'}</p>
            </div>
            {!passwordResetStep ? (
              <>
                <div className="auth-role-tabs" role="group" aria-label="Choose account type">
                  <button type="button" className={'auth-role-tab' + (loginRole === 'user' ? ' active' : '')} aria-pressed={loginRole === 'user'} onClick={() => { setLoginRole('user'); setAuthMode('login'); setAuthError(''); setPassword(''); setResetMessage(''); }}>User</button>
                  <button type="button" className={'auth-role-tab' + (loginRole === 'admin' ? ' active' : '')} aria-pressed={loginRole === 'admin'} onClick={() => { setLoginRole('admin'); setAuthMode('login'); setAuthError(''); setPassword(''); setResetMessage(''); }}>Admin</button>
                </div>
                {loginRole === 'user' && <div className="auth-gate-mode-tabs" role="group" aria-label="User account action">
                  <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => { setAuthMode('login'); setAuthError(''); setResetMessage(''); }}>Sign in</button>
                  <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => { setAuthMode('register'); setAuthError(''); setResetMessage(''); }}>Create account</button>
                </div>}
                <form className="auth-gate-form" onSubmit={submitAuth}>
                  {authMode === 'register' && loginRole === 'user' && <label>Full name<input required minLength={2} maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" autoComplete="name" /></label>}
                  <label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="username" /></label>
                  <label>Password<input required type="password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} /></label>
                  {authMode === 'login' && <button type="button" className="password-reset-link" onClick={() => { setPasswordResetStep('request'); setAuthError(''); setResetMessage(''); setResetOtp(''); setResetToken(''); setPassword(''); }}>Forgot password?</button>}
                  <button className="primary-button auth-gate-submit" type="submit" disabled={authBusy}>
                    {authBusy ? 'Please wait…' : authMode === 'register' ? 'Create user account' : loginRole === 'admin' ? 'Sign in as administrator' : 'Sign in to workspace'} <span>→</span>
                  </button>
                </form>
                {authError && <div role="alert" className="error-box auth-gate-error">{authError}</div>}
                {resetMessage && <div role="status" className="inline-notice password-reset-message">{resetMessage}</div>}
                {loginRole === 'admin' ? (
                  <div className="auth-gate-security-note"><strong>Administrator access</strong><p>Admin accounts are provisioned by the project administrator through the backend environment configuration. Public sign-up cannot create an admin account.</p></div>
                ) : (
                  <div className="auth-gate-security-note"><strong>Your account stays protected</strong><p>Passwords are hashed by the backend. Use a disposable academic-demo account and never enter a personal password.</p></div>
                )}
              </>
            ) : (
              <div className="password-reset-panel">
                <div className="auth-gate-card-heading password-reset-heading">
                  <div className="section-kicker">ACCOUNT RECOVERY</div>
                  <h2>Reset your password</h2>
                  <p>Verify your email with a one-time code, then choose a new password.</p>
                </div>

                {passwordResetStep === 'request' && (
                  <form className="auth-gate-form" onSubmit={requestPasswordReset}>
                    <p className="password-reset-hint">Enter your account email and we will send a one-time code if the account exists.</p>
                    <label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
                    <button className="primary-button auth-gate-submit" type="submit" disabled={resetBusy}>{resetBusy ? 'Please wait…' : 'Send verification code'} <span>→</span></button>
                  </form>
                )}

                {passwordResetStep === 'verify' && (
                  <form className="auth-gate-form" onSubmit={verifyPasswordResetOtp}>
                    <p className="password-reset-hint">Enter the 6-digit code sent to <strong>{email}</strong>.</p>
                    <label>6-digit email code<input required type="text" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} value={resetOtp} onChange={(event) => setResetOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" autoComplete="one-time-code" /></label>
                    <button className="primary-button auth-gate-submit" type="submit" disabled={resetBusy || resetOtp.length !== 6}>{resetBusy ? 'Please wait…' : 'Verify code'} <span>→</span></button>
                    <button type="button" className="text-button password-reset-secondary" onClick={() => { setPasswordResetStep('request'); setResetOtp(''); setAuthError(''); setResetMessage(''); }}>Use a different email</button>
                  </form>
                )}

                {passwordResetStep === 'reset' && (
                  <form className="auth-gate-form" onSubmit={submitNewPassword}>
                    <p className="password-reset-hint">Email verified for <strong>{email}</strong>. Choose a password with at least 8 characters.</p>
                    <label>New password<input required type="password" minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" /></label>
                    <label>Confirm new password<input required type="password" minLength={8} maxLength={128} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} autoComplete="new-password" /></label>
                    <button className="primary-button auth-gate-submit" type="submit" disabled={resetBusy}>{resetBusy ? 'Please wait…' : 'Save new password'} <span>→</span></button>
                  </form>
                )}

                {authError && <div role="alert" className="error-box auth-gate-error">{authError}</div>}
                {resetMessage && <div role="status" className="inline-notice password-reset-message">{resetMessage}</div>}
                <button type="button" className="text-button password-reset-secondary" onClick={() => { setPasswordResetStep(''); setResetOtp(''); setResetToken(''); setNewPassword(''); setConfirmNewPassword(''); setAuthError(''); setResetMessage(''); setAuthMode('login'); }}>Back to sign in</button>
              </div>
            )}
            <div className="auth-gate-connection">
              <span className={'status-dot ' + connection} />
              <span>{connection === 'connected' ? 'Backend connected' : connection === 'checking' ? 'Checking backend…' : connection === 'error' ? 'Backend not connected' : 'Backend not checked'}</span>
              <button type="button" className="text-button" onClick={checkBackend} disabled={checking}>{checking ? 'Checking…' : 'Check connection'}</button>
            </div>
          </section>
        </div>
      </div>
      </Localized>
      </LanguageContext.Provider>
    );
  }

  return (
    <LanguageContext.Provider value={language}>
    <Localized>
    <div className="app-shell" lang={language} data-language={language}>
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark">LC</div><div><div className="brand-name">Legal Copilot</div><div className="brand-caption">LEGAL INFORMATION ASSISTANT</div></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="navigation" aria-label="Main navigation">
          <a className={navClass('overview')} href="#overview" onClick={() => setActiveSection('overview')} aria-current={activeSection === 'overview' ? 'page' : undefined}><span>▦</span> Overview</a>
          <a className={navClass('ask')} href="#ask" onClick={() => setActiveSection('ask')} aria-current={activeSection === 'ask' ? 'page' : undefined}><span>✳</span> Ask in English / বাংলা</a>
          <a className={navClass('ai-chat')} href="#ai-chat" onClick={() => setActiveSection('ai-chat')} aria-current={activeSection === 'ai-chat' ? 'page' : undefined}><span>✧</span> AI Legal Chatbot</a>
          <a className={navClass('documents')} href="#documents" onClick={() => setActiveSection('documents')} aria-current={activeSection === 'documents' ? 'page' : undefined}><span>▤</span> Document assistant</a>
          {currentUser?.role === 'admin' && <a className={navClass('admin')} href="#admin" onClick={() => setActiveSection('admin')} aria-current={activeSection === 'admin' ? 'page' : undefined}><span>⚙</span> Admin panel</a>}
          <a className={navClass('lawyers')} href="#lawyers" onClick={() => setActiveSection('lawyers')} aria-current={activeSection === 'lawyers' ? 'page' : undefined}><span>⚖</span> Find a lawyer</a>
          <a className={navClass('navigator')} href="#navigator" onClick={() => setActiveSection('navigator')} aria-current={activeSection === 'navigator' ? 'page' : undefined}><span>⌕</span> Issue navigator</a>
          <a className={navClass('history')} href="#history" onClick={() => setActiveSection('history')} aria-current={activeSection === 'history' ? 'page' : undefined}><span>◷</span> My private history</a>
          <a className={navClass('glossary')} href="#glossary" onClick={() => setActiveSection('glossary')} aria-current={activeSection === 'glossary' ? 'page' : undefined}><span>▤</span> Legal glossary</a>
          <a className={navClass('consultation')} href="#consultation" onClick={() => setActiveSection('consultation')} aria-current={activeSection === 'consultation' ? 'page' : undefined}><span>✓</span> Consultation prep</a>
        </nav>
        <div className="sidebar-bottom"><div className="prototype-label">ACADEMIC PROJECT</div><p>Bangladesh-focused legal information and document assistance.</p><div className="version-label">Prototype v0.6</div></div>
      </aside>

      <main className="main-content">
        <div id="overview" className="overview-content">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {activeSectionTitle}</div><LanguagePicker language={language} setLanguage={setLanguage} /><div className="topbar-right"><span className="topbar-dot" /> Development environment <span className="topbar-user">{currentUser.full_name} · {currentUser.role}</span><button type="button" className="text-button topbar-signout" onClick={signOut}>Sign out</button></div></header>
        <section className="welcome-section">
          <div className="eyebrow">YOUR LEGAL INFORMATION WORKSPACE</div>
          <h1>Clarity begins with<br /><span>the right information.</span></h1>
          <p className="welcome-copy">Explore Bangladesh legal information, prepare for a lawyer consultation and review sample directory profiles with transparent prototype fee fields.</p>
          <div className="notice"><span className="notice-icon">i</span><p><strong>Important:</strong> This is an academic prototype. It does not provide legal advice. Lawyer profiles and fees are fictional sample data, not real recommendations, credentials or offers. Verify legal information with a qualified professional.</p></div>
        </section>
        <section className="connection-panel" aria-live="polite">
          <div className="connection-copy"><div className="section-kicker">DEVELOPMENT CHECK</div><h2>Backend connection</h2><p>{serverMessage}</p></div>
          <div className="connection-action"><div className={'connection-status ' + connection}><span className="status-dot" />{connection === 'connected' ? 'Connected' : connection === 'checking' ? 'Checking...' : connection === 'error' ? 'Not connected' : 'Not checked'}</div><button className="primary-button" onClick={checkBackend} disabled={checking}>{checking ? 'Checking...' : 'Check backend'} <span>→</span></button></div>
        </section>
        <section className="features-section">
          <Heading kicker="PRODUCT MODULES" title="What is included in this prototype" note="Current implementation scope" />
          <div className="feature-grid">
            <Feature number="01" title="Legal Q&A" description="Retrieve passages from the selected legal corpus with an insufficient-source fallback." status="Working demo" />
            <Feature number="02" title="Lawyer directory" description="Search demo profiles by legal expertise, district, mode and sample fee." status="Working demo" />
            <Feature number="03" title="Private history" description="Signed-in users can view and delete only their own saved question history." status="Working API" />
            <Feature number="04" title="Preparation tools" description="Issue navigator, glossary and consultation checklist organise information." status="Guidance tool" />
            <Feature number="05" title="Document assistant" description="Extract text from PDF, DOCX and TXT files, produce an extractive overview and highlight clauses for human review." status="Working demo" />
            <Feature number="06" title="Bangla legal Q&A" description="Match a limited set of Bangla legal terms to curated Bangla notes in the lease-law corpus." status="Limited corpus" />
            <Feature number="07" title="Admin source tools" description="Administrators can add, edit and deactivate supplementary legal-source entries." status="Admin only" />
          </div>
        </section>
        </div>

        <section id="ask" className="content-section">
          <Heading kicker="LEGAL QUESTION" title="Ask a legal question" note="Curated knowledge-base retrieval" />
          <form className="panel-form" onSubmit={submitQuestion}>
            <label htmlFor="legal-question">Your question about Bangladesh law / বাংলাদেশে আইন সম্পর্কিত প্রশ্ন</label>
            <textarea id="legal-question" value={question} onChange={(event) => setQuestion(event.target.value)} minLength={5} maxLength={1000} required rows={4} placeholder="English or বাংলা: ভাড়ার চুক্তি বাতিল করতে কত দিনের নোটিশ দিতে হয়?" />
            <div className="form-footer"><span>{question.length}/1000 characters · Minimum 5</span><button className="primary-button" type="submit" disabled={submittingQuestion}>{submittingQuestion ? 'Sending...' : 'Submit question'} <span>→</span></button></div>
          </form>
          {questionError && <div role="alert" className="error-box">{questionError}</div>}
          {questionResult && <div aria-live="polite" className="result-panel">
            <div className="result-label">RESULT: {questionResult.status && questionResult.status.replaceAll('_', ' ').toUpperCase()}</div>
            <p className="result-answer">{questionResult.answer || questionResult.message}</p>
            {questionResult.answer_type && <p className="small-muted">Answer type: Curated source summary (not AI-generated)</p>}
            {questionResult.retrieval && <p className="small-muted">Retrieval: {questionResult.retrieval.method} · Matching passages: {questionResult.retrieval.matched_chunks}</p>}
            {questionResult.sources && questionResult.sources.map((source, index) => <article className="source-card" key={source.chunk_id || index}><strong>{source.title} · {source.section}</strong><p>{source.section_title}</p><p>{source.excerpt}</p><a href={source.source_url} target="_blank" rel="noreferrer">Open source ↗</a><div className="small-muted">{source.source_publisher} · Accessed {source.accessed_on}</div></article>)}
            {questionResult.limitations && <ul className="limitations-list">{questionResult.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>}
            <p className="disclaimer-text">{questionResult.disclaimer}</p>
          </div>}
          {historySaveMessage && <p className="inline-notice">{historySaveMessage}</p>}
          <p className="small-muted">Current corpus: selected lease provisions from the Transfer of Property Act, 1882. Bangla matching uses a small curated vocabulary and stored Bangla notes; no LLM translation or answer generation is used.</p>
          <p className="small-muted">The answer follows the language of your question. Original legal excerpts and uploaded document text are kept in their source language.</p>
        </section>

        <section id="ai-chat" className="content-section">
          <AIChat authToken={authToken} language={language} />
        </section>

        <section id="documents" className="content-section">
          <Heading kicker="DOCUMENT ASSISTANT" title="Review a document's text" note="PDF · DOCX · TXT · JPG · PNG · 5 MB maximum" />
          <div className="privacy-note">Sign in before uploading. The application does not retain the upload after the request or save it to permanent document storage. The upload parser may use temporary spool storage while handling the request. Do not upload confidential client documents. This tool extracts text and flags terms for review; it does not provide legal advice.</div>
          <form className="document-form" onSubmit={analyzeDocument}>
            <label htmlFor="document-file">Choose a document</label>
            <input key={documentInputKey} id="document-file" type="file" accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/jpeg,image/png" onChange={(event) => { setDocumentFile(event.target.files?.[0] || null); setDocumentResult(null); setDocumentError(''); }} />
            <div className="form-footer"><span>{documentFile ? documentFile.name + ' · ' + Math.ceil(documentFile.size / 1024) + ' KB' : 'Supported formats: PDF, DOCX, TXT, JPG and PNG'}</span><button className="primary-button" type="submit" disabled={documentBusy || !documentFile}>{documentBusy ? 'Analysing...' : 'Analyse document'} <span>→</span></button></div>
          </form>
          {!authToken && <p className="small-muted">Sign in from the private history section before using this tool.</p>}
          {documentError && <div role="alert" className="error-box">{documentError}</div>}
          {documentResult && <div className="document-result" aria-live="polite">
            <div className="result-label">DOCUMENT TEXT REVIEW · {documentResult.file_type}</div>
            <p className="small-muted">{documentResult.filename} · {documentResult.extracted_characters.toLocaleString()} extracted characters</p>
            <h3>Extractive overview</h3><p>{documentResult.summary}</p>
            <h3>Key text points</h3><ul>{documentResult.key_points.map((point, index) => <li key={index}>{point}</li>)}</ul>
            <h3>Terms to review</h3>
            {documentResult.review_flags.length === 0 ? <p>No configured review terms were found in the extracted text. This does not mean the document is risk-free.</p> : <ul>{documentResult.review_flags.map((flag, index) => <li key={index}><strong>{flag.topic}</strong> · matched “{flag.matched_term}” — {flag.note}</li>)}</ul>}
            <p className="small-muted">{documentResult.processing_note}</p>
            <ul className="limitations-list">{documentResult.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>
            <p className="disclaimer-text">{documentResult.disclaimer}</p>
          </div>}
        </section>

        <section id="lawyers" className="content-section">
          <Heading kicker="LAWYER DISCOVERY" title="Find a lawyer by expertise" note="Fictional demonstration profiles only" />
          <div className="directory-warning">Demo directory: every profile and fee below is fictional sample data. No real lawyer is listed or verified, and no appointment or payment can be made through this prototype.</div>
          <LawyerRecommender language={language} />
          <div className="filter-grid">
            <div className="lawyer-search-control">
              <input
                type="search"
                aria-label="Search lawyer by name or legal topic"
                value={searchLawyer}
                onChange={(event) => setSearchLawyer(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Escape') setSearchLawyer(''); }}
                placeholder="Search lawyer name (e.g. Demo Lawyer 01)"
                autoComplete="off"
              />
              {searchLawyer && <button className="search-clear-button" type="button" aria-label="Clear lawyer search" onClick={() => setSearchLawyer('')}>×</button>}
            </div>
            <select aria-label="Expertise filter" value={expertiseFilter} onChange={(event) => setExpertiseFilter(event.target.value)}><option value="">All expertise</option><option>Family Law</option><option>Property Law</option><option>Criminal Law</option><option>Company Law</option><option>Employment Law</option><option>Consumer Rights</option><option>Tenancy</option></select>
            <select aria-label="District filter" value={districtFilter} onChange={(event) => setDistrictFilter(event.target.value)}><option value="">All districts</option><option>Dhaka</option><option>Chattogram</option><option>Rajshahi</option><option>Sylhet</option><option>Khulna</option></select>
            <select aria-label="Consultation mode filter" value={modeFilter} onChange={(event) => setModeFilter(event.target.value)}><option value="">Any mode</option><option>Online</option><option>In-person</option></select>
            <input aria-label="Maximum sample fee in BDT" type="number" min="0" max="1000000" value={maxFee} onChange={(event) => setMaxFee(event.target.value)} placeholder="Max sample fee (৳)" />
          </div>
          <div className="lawyer-results-toolbar">
            <p className="lawyer-results-count" aria-live="polite">
              {lawyerLoading ? 'Searching the directory…' : lawyerError ? 'Directory unavailable' : lawyers.length + ' matching ' + (lawyers.length === 1 ? 'profile' : 'profiles')}
            </p>
            {(searchLawyer.trim() || expertiseFilter || districtFilter || modeFilter || maxFee !== '') &&
              <button className="text-button" type="button" onClick={resetLawyerFilters}>Clear all filters</button>}
          </div>
          {lawyerError && <div role="alert" className="error-box">{lawyerError} · Make sure the backend is running.</div>}
          {!lawyerLoading && !lawyerError && lawyers.length === 0 && (
            <div className="lawyer-empty-state" role="status">
              <div className="lawyer-empty-icon">⌕</div>
              <h3>{searchLawyer.trim() ? 'Could not find a lawyer matching "' + searchLawyer.trim() + '".' : 'No lawyer profiles match these filters.'}</h3>
              <p>{searchLawyer.trim()
                ? 'No demo profile matches that name or search term. Check the spelling, try part of the name, or search by legal expertise.'
                : 'Try changing your filters or clear them to see all available demo profiles.'}</p>
              <button className="primary-button" type="button" onClick={resetLawyerFilters}>Clear search and filters <span>→</span></button>
            </div>
          )}
          <div className="lawyer-grid">
            {lawyers.map((lawyer) => <article className="lawyer-card" key={lawyer.id}>
              <div className="lawyer-card-top"><div className="avatar-placeholder">⚖</div><span className="demo-tag">DEMO PROFILE</span></div>
              <h3>{lawyer.display_name}</h3><p className="lawyer-headline">{lawyer.headline}</p><p className="lawyer-bio">{lawyer.bio}</p>
              <div className="lawyer-meta"><strong>Expertise</strong><span>{lawyer.expertise.join(' · ')}</span></div>
              <div className="lawyer-meta"><strong>Experience</strong><span>{lawyer.experience_years} years (sample)</span></div>
              <div className="lawyer-meta"><strong>Location</strong><span>{lawyer.district} · {lawyer.court}</span></div>
              <div className="lawyer-meta"><strong>Languages</strong><span>{lawyer.languages.join(', ')}</span></div>
              <div className="lawyer-meta"><strong>Mode</strong><span>{lawyer.consultation_modes.join(', ')}</span></div>
              <div className="fee-line"><strong>৳{lawyer.fee_amount.toLocaleString('en-BD')}</strong><span>{lawyer.fee_unit}</span></div>
              <p className="fee-note">{lawyer.fee_note}</p>
              <button className={'compare-button ' + (comparedLawyers.some((item) => item.id === lawyer.id) ? 'selected' : '')} onClick={() => toggleCompare(lawyer)} disabled={!comparedLawyers.some((item) => item.id === lawyer.id) && comparedLawyers.length >= 3}>{comparedLawyers.some((item) => item.id === lawyer.id) ? '✓ Added to compare' : '＋ Compare profile'}</button>
              <p className="verification-note">Status: {lawyer.verification_status.replaceAll('_', ' ')}</p>
            </article>)}
          </div>
          {comparedLawyers.length > 0 && <div className="comparison-panel"><div className="comparison-header"><h3>Compare selected sample profiles ({comparedLawyers.length}/3)</h3><button className="text-button" onClick={() => setComparedLawyers([])}>Clear</button></div><div className="comparison-grid">
            {comparedLawyers.map((lawyer) => <div className="comparison-item" key={lawyer.id}><strong>{lawyer.display_name}</strong><span>{lawyer.expertise.join(', ')}</span><span>{lawyer.experience_years} sample years</span><span>৳{lawyer.fee_amount.toLocaleString('en-BD')} / {lawyer.fee_unit}</span><span>{lawyer.district} · {lawyer.consultation_modes.join(', ')}</span></div>)}
          </div></div>}
        </section>

        <section id="navigator" className="content-section">
          <Heading kicker="LEGAL ISSUE NAVIGATOR" title="Start with the right documents" note="Preparation aid, not legal assessment" />
          <div className="issue-layout"><div className="issue-list">
            {issueGuides.map((issue) => <button className={'issue-choice ' + (selectedIssue === issue.id ? 'active' : '')} key={issue.id} onClick={() => setSelectedIssue(issue.id)}><strong>{issue.title}</strong><span>{issue.subtitle}</span></button>)}
          </div><div className="issue-detail"><h3>{chosenIssue.title}</h3><p>{chosenIssue.description}</p><h4>Documents and details to organise</h4><ul>{chosenIssue.items.map((item) => <li key={item}>{item}</li>)}</ul></div></div>
        </section>

        <section id="history" className="content-section">
          <Heading kicker="PRIVACY CONTROLS" title="My private question history" note="Account-owned records" />
          <div className="privacy-note">History is available only after sign-in. The backend filters every history request by the authenticated user ID. Admins do not have a general endpoint to view private user history. The access token stays in React memory for this browser session and is not written to local storage.</div>
          {!currentUser ? <div className="auth-panel">
            <p className="small-muted">Sign in to view your private question history.</p>
          </div> : <div className="history-panel">
            <div className="history-header"><div><strong>{currentUser.full_name}</strong><span>{currentUser.email} · {currentUser.role}</span></div><div className="history-actions"><button className="text-button" onClick={() => loadHistory(authToken)}>Refresh</button><button className="text-button danger-text" onClick={deleteAllHistory}>Delete all</button><button className="text-button" onClick={signOut}>Sign out</button></div></div>
            {historyError && <div role="alert" className="error-box">{historyError}</div>}
            {history.length === 0 ? <p className="empty-state">No saved questions yet. Ask a question while signed in to save it here.</p> : history.map((item) => <article className="history-item" key={item.id}><div><strong>{item.question}</strong><span>{new Date(item.created_at).toLocaleString()} · {item.result_status}</span>{item.answer_summary && <p>{item.answer_summary}</p>}</div><button className="text-button danger-text" onClick={() => deleteHistoryItem(item.id)}>Delete</button></article>)}
          </div>}
        </section>

        {currentUser?.role === 'admin' && <section id="admin" className="content-section">
          <Heading kicker="ADMINISTRATION" title="Legal source management" note="Administrator account required" />
          <div className="privacy-note">This panel manages supplementary source records stored in the database. The original bundled demo corpus remains a read-only seed file. Only an account provisioned with ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env can use these controls.</div>
          <form className="admin-source-form" onSubmit={saveAdminSource}>
            <div className="admin-form-grid">
              <label>Act / source title<input required minLength={3} maxLength={180} value={adminSourceForm.act_title} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, act_title: event.target.value })} /></label>
              <label>Act number<input value={adminSourceForm.act_number} maxLength={100} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, act_number: event.target.value })} /></label>
              <label>Section / clause<input required value={adminSourceForm.section} maxLength={100} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, section: event.target.value })} /></label>
              <label>Section title<input required value={adminSourceForm.section_title} maxLength={220} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, section_title: event.target.value })} /></label>
              <label>Source URL<input required type="url" value={adminSourceForm.source_url} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, source_url: event.target.value })} /></label>
              <label>Publisher<input required value={adminSourceForm.source_publisher} maxLength={220} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, source_publisher: event.target.value })} /></label>
              <label>Accessed on<input type="date" value={adminSourceForm.accessed_on} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, accessed_on: event.target.value })} /></label>
              <label>Keywords (comma separated)<input value={adminSourceForm.keywords} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, keywords: event.target.value })} placeholder="lease, notice, tenant" /></label>
            </div>
            <label>Source excerpt<textarea required minLength={20} maxLength={12000} rows={4} value={adminSourceForm.excerpt} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, excerpt: event.target.value })} /></label>
            <label>Plain-language note (English)<textarea required minLength={20} maxLength={3000} rows={3} value={adminSourceForm.plain_language_note} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, plain_language_note: event.target.value })} /></label>
            <label>Plain-language note (Bangla)<textarea maxLength={3000} rows={3} value={adminSourceForm.plain_language_note_bn} onChange={(event) => setAdminSourceForm({ ...adminSourceForm, plain_language_note_bn: event.target.value })} /></label>
            <div className="form-footer"><span>{editingSourceId ? 'Editing source #' + editingSourceId : 'New supplementary source entry'}</span><div className="admin-form-actions"><button className="primary-button" type="submit" disabled={adminBusy}>{adminBusy ? 'Saving...' : editingSourceId ? 'Update source' : 'Add source'}</button>{editingSourceId && <button className="text-button" type="button" onClick={resetAdminSourceForm}>Cancel edit</button>}</div></div>
          </form>
          {adminError && <div role="alert" className="error-box">{adminError}</div>}
          {adminMessage && <p className="inline-notice">{adminMessage}</p>}
          <div className="admin-source-list"><div className="comparison-header"><h3>Managed supplementary sources ({adminSources.length})</h3><button className="text-button" type="button" onClick={() => loadAdminSources(authToken)}>Refresh</button></div>
            {adminSources.length === 0 ? <p className="empty-state">No administrator-added sources yet.</p> : adminSources.map((source) => <article className="admin-source-item" key={source.id}><div><strong>{source.act_title} · {source.section}</strong><p>{source.section_title}</p><span>{source.source_publisher} · {source.accessed_on}</span></div><div className="admin-source-actions"><button className="text-button" type="button" onClick={() => editAdminSource(source)}>Edit</button><button className="text-button danger-text" type="button" onClick={() => deleteAdminSource(source.id)}>Deactivate</button></div></article>)}
          </div>
        </section>}

        <section id="glossary" className="content-section">
          <Heading kicker="LEGAL GLOSSARY" title="Understand common legal terms" note="Plain-language learning aid" />
          <input className="glossary-search" value={glossarySearch} onChange={(event) => setGlossarySearch(event.target.value)} placeholder="Search a legal term…" aria-label="Search legal glossary" />
          <div className="glossary-grid">{filteredGlossary.map((entry) => <article className="glossary-card" key={entry[0]}><h3>{entry[0]}</h3><p>{entry[1]}</p></article>)}</div>
          {filteredGlossary.length === 0 && <p className="empty-state">No matching term found.</p>}
        </section>

        <section id="consultation" className="content-section">
          <Heading kicker="CONSULTATION PREPARATION" title="Before you meet a lawyer" note="Tick off what you have prepared" />
          <div className="checklist-panel"><p>Use this list to prepare for a conversation. It does not replace advice or a lawyer’s document review.</p><div className="checklist-progress">{checkedPrepItems.length} of {preparation.length} prepared</div>
            {preparation.map((item, index) => <label className="checklist-row" key={item}><input type="checkbox" checked={checkedPrepItems.includes(index)} onChange={(event) => setCheckedPrepItems((items) => event.target.checked ? [...items, index] : items.filter((value) => value !== index))} /><span>{item}</span></label>)}
          </div>
        </section>
         <footer className="page-footer"><span>Legal Copilot · Academic prototype v0.6</span><span>Information support only · Not legal advice · Demo lawyer data only</span></footer>
      </main>
    </div>
    </Localized>
    </LanguageContext.Provider>
  );
}

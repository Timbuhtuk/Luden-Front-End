export const en = {
  // Header & Navigation
  searchPlaceholder: 'Search',
  recommendations: 'Recommendations',
  categories: 'Categories',
  sale: 'Sale',
  backToStore: 'Back to store',

  // Language & UI
  language: {
    english: 'English',
    ukrainian: 'Українська',
  },

  // Categories
  allGames: 'All Games',
  allDiscounts: 'All discounts',
  off50: '50%+ Off',
  off30: '30%+ Off',
  under10: 'Under 10€',
  freeGames: 'Free Games',

  // Messages
  noGames: 'No games found.',
  errorLoadingProducts: 'Unable to load the catalog. Please try again.',
  errorDeletingBill: 'Unable to delete the bill.',
  confirmDeleteBill: 'Delete this bill?',
  deleteBill: 'Delete bill',
  retry: 'Try again',
  loading: 'Loading...',

  // Auth - Login Page
  login: {
    welcomeBack: 'Welcome back to',
    subtitle: 'Build your collection of legendary games - start now!',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot password?',
    loginButton: 'Log in',
    loggingIn: '⏳ Logging in...',
    loginSuccess: '✅ Login successful! Redirecting...',
    loginError: '❌ Error: {error}',
    fillAllFields: 'Please fill in all fields.',
    loggingInGoogle: '⏳ Logging in with Google...',
    accountNotFound: '🤔 Account not found. Creating a new one...',
    accountCreated: '✅ Account created! Logging in...',
    orDivider: 'OR',
    noAccount: "Don't have an account?",
  },

  // Auth - Registration Page
  registration: {
    unknownError: 'Unknown error',
    welcome: 'Welcome to',
    subtitle: 'Build your collection of legendary games - start now!',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    confirmPasswordPlaceholder: 'Confirm password',
    fillAllFields: 'Please fill in all fields.',
    passwordsMismatch: 'Passwords do not match.',
    registering: '⏳ Registering...',
    registrationSuccess: '✅ Registration successful! Logging in...',
    loginFailed: '❌ Login failed. Please try logging in manually.',
    emailRegistered: '📧 Email already registered. Logging in...',
    processingGoogle: '⏳ Processing Google sign-in...',
    creatingAccount: '⏳ Creating account...',
    registrationComplete: '✅ Registration complete! Logging in...',
    couldNotLogin: 'Could not log in after registration.',
    accountExists: '📧 Account already exists. Logging in...',
    orDivider: 'OR',
    signUpButton: 'Sign Up',
    haveAccount: 'Already have an account?',
    googleLoginFailed: '❌ Google login failed.',
  },

  // Auth - Forgot Password Page
  forgotPassword: {
    title: 'Reset Password for',
    subtitle: 'Enter your email to receive a password reset link.',
    email: 'Email',
    emailPlaceholder: 'Email',
    resetLinkSent: 'Password reset link sent to your email!',
    enterEmail: 'Please enter your email.',
    sendResetLink: 'Send Reset Link',
    rememberPassword: 'Remember your password? Log In',
  },

  // Profile Page
  profile: {
    editProfile: 'Edit profile',
    switchAccount: 'Switch account',
    logout: 'Logout',
    myLibrary: 'My library',
    bonuses: 'Bonuses',
    bills: 'Bills',
    favorites: 'Favorites',
    noGamesInLibrary: 'No games in your library',
    purchaseGames: 'Purchase games to add them to your library',
    noBonuses: 'No bonuses available',
    completeAchievements: 'Complete achievements to earn bonuses',
    noBills: 'No bills available',
    browseStore: 'Browse the store to make a purchase',
    noFavorites: 'No favorites yet',
    addToFavorites: 'Add games to your favorites list',
    avatarUploaded: 'Avatar uploaded successfully!',
    avatarUploadFailed: 'Failed to upload avatar',
    switchedToAccount: 'Switched to account: {email}',
    switchAccountFailed: 'Failed to switch account',
    switchAccountError: 'An error occurred while switching account',
    loading: 'Loading...',
    current: '(Current)',
    addNewAccount: 'Add new account',
  },

  // Edit Profile Page
  editProfile: {
    backToProfile: 'Back to Profile',
    username: 'Username',
    usernamePlaceholder: 'Enter your username',
    email: 'Email',
    emailPlaceholder: 'Enter your email',
    password: 'Password',
    resetPassword: 'Reset Password',
    saveChanges: 'Save Changes',
    saving: 'Saving...',
    successMessage: '✅ {message}',
    errorMessage: '❌ Error: {error}',
    errorLoading: '❌ Error loading profile: {error}',
    loading: 'Loading...',
  },

  // Cart
    cart: {
        shoppingCart: 'Shopping cart',
        inLibrary: 'In library',
        alreadyOwned: 'This game is already in your library.',
        currencyConflict: 'Your cart contains games in another currency.',
        addFailed: 'Could not add the game to the cart.',
        continueShopping: 'Continue shopping',
        forMyAccount: 'For my account',
        forGift: 'For gift',
        country: 'Country',
        total: 'Total:',
        bonusesLuden: 'Bonuses Luden',
        available: 'Available',
        used: 'Used',
        loginToUseBonuses: 'Login to use bonuses',
        useAvailableBonuses: 'Use available bonuses',
        apply: 'Apply',
        totalAmount: 'Total amount:',
        reward: 'Reward:',
        bonusesLudenReward: 'Bonuses Luden',
        goToPayment: 'Go to payment',
        emptyCart: 'Your cart is empty',
        clearCart: 'Clear cart',
        deleteItem: 'Delete item',
        quantityPlus: '+',
        quantityMinus: '-',
    },

  // Countries
  countries: {
    ukraine: 'Ukraine',
    usa: 'USA',
    poland: 'Poland',
    spain: 'Spain',
    bulgaria: 'Bulgaria',
    germany: 'Germany',
    france: 'France',
    italy: 'Italy',
    czechRepublic: 'Czech Republic',
    romania: 'Romania',
  },

  // Bill Statuses
  billStatus: {
    paid: 'Paid',
    completed: 'Completed',
    pending: 'Pending',
    cancelled: 'Cancelled',
    refunded: 'Refunded',
    processing: 'Processing',
  },

  // Bonus Card
  bonus: {
    discount10: '10% discount',
    coins50: '50 coins',
    freeTrial: 'free trial',
    timeLeft: '{days}d {hours}h left',
    expired: 'Expired',
  },

  // Genres
  genres: {
    openWorld: 'Open World',
    rpg: 'RPG',
    action: 'Action',
    shooter: 'Shooter',
    indie: 'Indie',
    strategy: 'Strategy',
    horror: 'Horror',
    racing: 'Racing',
    adventure: 'Adventure',
    simulation: 'Simulation',
    sports: 'Sports',
    puzzle: 'Puzzle',
    fighting: 'Fighting',
    arcade: 'Arcade',
    platformer: 'Platformer',
    mmo: 'MMO',
    fps: 'FPS',
    battleroyale: 'Battle Royale',
  },

  // Sorting
  sort: {
    sortBy: 'Sort by',
    priceLowToHigh: 'Price: Low to High',
    priceHighToLow: 'Price: High to Low',
    nameAZ: 'Name: A-Z',
    nameZA: 'Name: Z-A',
  },

  // Aria Labels
  aria: {
      profileAvatar: 'Profile avatar',
      toggleCurrency: 'Select currency',
      close: 'Close',
      searchGames: 'Search games',
      profile: 'Profile',
      clearEmail: 'Clear email',
      clearPassword: 'Clear password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
    addToCart: 'Add to cart',
    removeFromFavorites: 'Remove from favorites',
    addToFavorites: 'Add to favorites',
    toggleTheme: 'Toggle theme',
    shoppingCart: 'Shopping cart',
    toggleLanguage: 'Toggle language',
  },

  // Game Details
  gameDetails: {
    developer: 'Developer',
    publisher: 'Publisher',
  },
} as const;

export type TranslationKeys = typeof en;

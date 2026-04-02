# Quick Start Guide - New Features

## How to Use the New Features

### 1. Country & Service Filtering

**Location:** Buy Number Page (`/buy`)

**How it works:**
1. Page opens showing all countries
2. Select a country → countries list hides, services list appears
3. Select a service → both lists hide, showing purchase confirmation
4. Click X buttons in the selected items bar to go back and change choices

**Expected UI Flow:**
```
Step 1: Select Country (all countries shown)
    ↓
Step 2: Select Service (country hidden, services shown)
    ↓
Step 3: Confirm & Buy (both hidden, purchase form shown)
```

---

### 2. Currency Selection

**Location:** Settings Page → Currency Tab (`/settings`)

**How to Change Currency:**
1. Click Settings (⚙) in sidebar
2. Click "Currency" tab (first tab)
3. Select currency from dropdown
4. Click "Save Currency" button
5. See success message and updated balance

**Supported Currencies:**
- 🇺🇸 USD (US Dollar) - Default
- 🇪🇺 EUR (Euro)
- 🇨🇲 XAF (Central African CFA Franc)
- 🇳🇬 NGN (Nigerian Naira)
- 🇰🇪 KES (Kenyan Shilling)
- 🇿🇦 ZAR (South African Rand)

**Where Currency is Used:**
- Dashboard: Balance display
- Buy Number: Price display
- Settings: Profile balance display
- All API responses: User object includes currency field

---

### 3. Forgot Password

**Location:** Login Page → "Forgot password?" link

**Two-Step Process:**

**Step 1: Request Reset Link**
1. Go to login page
2. Click "Forgot password?" link at bottom
3. Enter your email
4. Click "Send Reset Link"
5. See success message: "If email exists, reset link will be sent"

**Step 2: Reset Password**
1. Receive reset link (in dev mode, link shown in frontend/console)
2. Click reset link OR go to `/reset-password/{token}`
3. Enter new password (min 6 chars)
4. Confirm password
5. Click "Reset Password"
6. See success message and redirect to login

**Link Format (Dev):**
```
http://localhost:3000/reset-password/[token]
```

**In Production:**
- Link sent via email
- Valid for 1 hour
- Token hashed for security

---

### 4. Account Settings

**Location:** Settings Page (`/settings`)

**Three Sections:**

#### Currency Tab (💱)
- Select and update preferred currency
- Instant save and update

#### Password Tab (🔒)
1. Enter current password (verify access)
2. Enter new password (min 6 chars)
3. Confirm new password
4. Click "Change Password"

**Validation:**
- Current password must match account
- New password must be different from current
- Min 6 characters required
- Both new password fields must match

#### Profile Tab (👤)
- View-only information:
  - Email address
  - Current balance with currency
  - Account status (Active)
  - User role (user/admin)

---

## Testing Scenarios

### Test 1: Country/Service Filtering
```
1. Go to /buy
2. Verify country list shows
3. Click any country
4. Verify country list hides, service list shows
5. Click X next to country name
6. Verify both lists show again
7. Select country, then service
8. Verify purchase confirmation shows
9. Click X next to service
10. Verify service list shows again (country still selected)
```

### Test 2: Currency Change
```
1. Login with account
2. Note current balance and currency (default USD)
3. Go to /settings
4. Click Currency tab
5. Select different currency (e.g., XAF)
6. Click "Save Currency"
7. Verify success message
8. Logout and login again
9. Verify currency persisted
10. Check Settings page again - should show new currency
```

### Test 3: Forgot Password - Success
```
1. Go to /login
2. Click "Forgot password?"
3. Enter registered email
4. Click "Send Reset Link"
5. Verify message: "Reset link sent to email"
6. In dev mode: Copy the reset link from frontend console/response
7. Paste link in browser OR go to /reset-password/{token}
8. Enter new password (e.g., "NewPass123")
9. Confirm password
10. Click "Reset Password"
11. Verify redirect to /login
12. Login with new password
13. Verify successful login
```

### Test 4: Forgot Password - Invalid Email
```
1. Go to /login
2. Click "Forgot password?"
3. Enter non-existent email
4. Click "Send Reset Link"
5. Verify generic message: "If email exists, reset link will be sent"
(No difference between valid/invalid emails - security feature)
```

### Test 5: Change Password
```
1. Login
2. Go to /settings
3. Click Password tab (🔒)
4. Enter current password
5. Enter new password
6. Confirm new password
7. Click "Change Password"
8. Verify success message
9. Logout
10. Login with new password
11. Verify successful login
```

### Test 6: Settings Profile Tab
```
1. Login
2. Go to /settings
3. Click Profile tab (👤)
4. Verify all fields are read-only
5. Check displayed information:
   - Email matches logged-in user
   - Balance shows correct format (X.XX Currency)
   - Status shows "Active"
   - Role shows correctly (user or admin)
```

---

## Common Issues & Solutions

### Issue: Currency not saving
**Solution:** Ensure user is authenticated. Check browser console for errors. Try clearing localStorage and logging in again.

### Issue: Reset link not working
**Solution:** In dev mode, links expire after 1 hour. Generate new link if needed. Check that token is exactly copied.

### Issue: Password change shows "current password incorrect"
**Solution:** Verify you're entering the correct current password. Try copying/pasting to avoid typos.

### Issue: Settings page shows wrong email/balance
**Solution:** Refresh page or logout/login to sync user data. Check that you're viewing the correct account.

---

## API Endpoints Reference

### Authentication
```
POST /api/auth/forgot-password
  Body: { email: "user@example.com" }
  
POST /api/auth/reset-password
  Body: { token: "...", password: "newpass" }
  
POST /api/auth/change-password
  Body: { currentPassword: "oldpass", newPassword: "newpass" }
  Header: Authorization: Bearer {token}
  
PUT /api/auth/update-currency
  Body: { currency: "USD" | "EUR" | "XAF" | "NGN" | "KES" | "ZAR" }
  Header: Authorization: Bearer {token}
```

---

## Browser Console Debugging

### Check Currency in localStorage
```javascript
localStorage.getItem('currency')
```

### Check User Object
```javascript
JSON.parse(localStorage.getItem('user'))
```

### Check API Token
```javascript
localStorage.getItem('token')
```

### Monitor API Calls
- Open DevTools (F12)
- Go to Network tab
- Perform action
- Watch requests/responses

### View Console Logs
- Auth errors logged: `console.error('Auth error:', ...)`
- Check for backend response messages

---

## Features Checklist

- [x] Country/Service filtering UI
- [x] Currency field in database
- [x] Currency dropdown in settings
- [x] Currency persistence (localStorage + database)
- [x] Forgot password endpoint
- [x] Reset password endpoint
- [x] Change password endpoint
- [x] Password reset token generation
- [x] Token expiration (1 hour)
- [x] ForgotPassword page (request + reset)
- [x] Settings page (currency, password, profile tabs)
- [x] Settings link in sidebar
- [x] Login forgot password link
- [x] All API integrations
- [x] Error handling and validation
- [x] Success messages
- [x] Loading states

---

## Next Steps

1. **Email Integration**: Configure SMTP/SendGrid for production email sending
2. **Email Templates**: Create HTML email templates for password reset
3. **Currency Conversion**: Add exchange rates if displaying prices in different currencies
4. **Two-Factor Auth**: Add 2FA for additional security
5. **Email Verification**: Add email verification during signup


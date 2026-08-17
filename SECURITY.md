# Security Policy

## Reporting a Vulnerability

We take the security of this project seriously. If you discover a security vulnerability, please follow these steps:

### How to Report

1. **DO NOT** open a public GitHub issue for security vulnerabilities
2. Email security reports to: **[Repository Owner Email - to be configured]**
3. Include in your report:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if available)
   - Your contact information for follow-up

### What to Expect

- **Initial Response**: Within 48 hours
- **Status Updates**: Every 7 days until resolution
- **Disclosure Timeline**: 90 days from initial report (or when patch is available)
- **Credit**: Security researchers will be credited in release notes (if desired)

### Scope

Security issues in scope:
- Authentication and authorization flaws
- Token/session management vulnerabilities
- Injection vulnerabilities (XSS, SQL injection, etc.)
- CSRF, CORS, and other web security issues
- Cryptographic weaknesses
- Information disclosure
- Dependency vulnerabilities

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| Latest  | :white_check_mark: |
| < 1.0   | :x:                |

## Known Security Limitations

### ⚠️ Critical: This is a Demonstration Implementation

**This codebase is intended for demonstration and learning purposes only.** The current implementation has several known security limitations that make it **unsuitable for production use without significant security enhancements.**

### Current Security Issues

#### 1. Client-Side Token Storage (CRITICAL)

**Issue**: Tokens are stored in browser `localStorage`

**Risk**: 
- Vulnerable to XSS attacks
- Accessible to any JavaScript code on the page
- No protection against CSRF
- Persists across browser sessions

**Production Solution**:
```javascript
// ❌ NEVER do this in production
localStorage.setItem('qbo_auth', JSON.stringify(tokens));

// ✅ Use secure backend session management
// Backend sets HttpOnly cookie:
res.cookie('session', sessionId, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 3600000
});
```

#### 2. Client Secret Exposure (CRITICAL)

**Issue**: Client secret may be exposed to frontend code

**Risk**:
- Anyone can view source and extract credentials
- Compromised secret allows impersonation of your application
- Cannot be revoked without app-wide updates

**Production Solution**:
- **NEVER** include client secret in frontend code
- All OAuth flows must happen on backend
- Use environment variables or secret managers
- Rotate credentials regularly

```javascript
// ❌ NEVER expose client secret to frontend
const clientSecret = 'your_secret_here';

// ✅ Backend only
// server.js (Node.js backend)
const clientSecret = process.env.QB_CLIENT_SECRET;
```

#### 3. OAuth State Validation

**Issue**: While CSRF protection is implemented, state is stored in `sessionStorage`

**Risk**:
- sessionStorage can be accessed by JavaScript
- Not ideal for cross-tab OAuth flows
- Limited protection in complex scenarios

**Production Solution**:
- Store state server-side with encrypted session ID
- Use signed, encrypted cookies
- Implement PKCE (Proof Key for Code Exchange)

```javascript
// ✅ Backend state management
app.get('/auth/quickbooks', (req, res) => {
  const state = crypto.randomBytes(32).toString('hex');
  req.session.oauthState = state;
  req.session.oauthTimestamp = Date.now();
  // Redirect to OAuth URL with state
});

app.get('/callback', (req, res) => {
  const { state } = req.query;
  if (state !== req.session.oauthState) {
    return res.status(403).send('Invalid state');
  }
  if (Date.now() - req.session.oauthTimestamp > 600000) {
    return res.status(403).send('State expired');
  }
  // Continue OAuth flow
});
```

#### 4. Token Refresh

**Issue**: Token refresh happens client-side with refresh tokens exposed

**Risk**:
- Refresh tokens are long-lived credentials
- If compromised, attacker has extended access
- No server-side revocation

**Production Solution**:
- Refresh tokens should never leave the backend
- Backend handles all token refresh operations
- Implement token rotation
- Add refresh token revocation

```javascript
// ✅ Backend token refresh
app.post('/api/refresh', async (req, res) => {
  const refreshToken = req.session.refreshToken; // Stored server-side
  
  try {
    const response = await axios.post(
      'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      }),
      {
        auth: {
          username: process.env.QB_CLIENT_ID,
          password: process.env.QB_CLIENT_SECRET
        }
      }
    );
    
    // Store new tokens server-side
    req.session.accessToken = response.data.access_token;
    req.session.refreshToken = response.data.refresh_token;
    req.session.expiresAt = Date.now() + (response.data.expires_in * 1000);
    
    res.json({ success: true });
  } catch (error) {
    res.status(401).json({ error: 'Token refresh failed' });
  }
});
```

#### 5. Input Validation

**Issue**: Limited server-side validation

**Risk**:
- Injection attacks
- Data corruption
- API abuse

**Production Solution**:
- Validate all inputs server-side
- Sanitize data before API calls
- Implement rate limiting
- Use parameterized queries

```javascript
// ✅ Input validation
const { body, validationResult } = require('express-validator');

app.post('/api/customers',
  body('DisplayName').trim().isLength({ min: 1, max: 100 }),
  body('PrimaryEmailAddr.Address').isEmail(),
  body('PrimaryPhone.FreeFormNumber').matches(/^\(\d{3}\) \d{3}-\d{4}$/),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // Process request
  }
);
```

## Production Security Checklist

Before deploying to production, ensure you have implemented:

### Authentication & Authorization

- [ ] OAuth flows handled entirely on backend
- [ ] Client secret stored securely (environment variables/secret manager)
- [ ] PKCE implemented for OAuth
- [ ] State parameter validated with time limits
- [ ] Session management with secure, HttpOnly cookies
- [ ] Multi-factor authentication (MFA) implemented
- [ ] Regular credential rotation schedule

### Token Management

- [ ] Tokens never sent to frontend
- [ ] Access tokens short-lived (< 1 hour)
- [ ] Refresh tokens stored encrypted at rest
- [ ] Token refresh happens server-side only
- [ ] Token revocation implemented
- [ ] Automatic token cleanup on logout

### Data Protection

- [ ] All sensitive data encrypted at rest
- [ ] TLS 1.3 for all connections
- [ ] Secrets managed with proper secret manager (not .env files)
- [ ] Database credentials rotated regularly
- [ ] PII handling complies with regulations (GDPR, CCPA)
- [ ] Audit logging for all sensitive operations

### API Security

- [ ] Rate limiting implemented
- [ ] Request signing for API calls
- [ ] Input validation on all endpoints
- [ ] Output encoding to prevent XSS
- [ ] CORS policies properly configured
- [ ] Content Security Policy (CSP) headers
- [ ] API versioning implemented

### Infrastructure

- [ ] Web Application Firewall (WAF)
- [ ] DDoS protection
- [ ] IP allowlisting where possible
- [ ] Security headers configured
- [ ] Regular security updates applied
- [ ] Vulnerability scanning automated
- [ ] Penetration testing completed

### Monitoring & Response

- [ ] Security monitoring and alerting
- [ ] Anomaly detection for OAuth flows
- [ ] Failed authentication attempt tracking
- [ ] Audit trail for all sensitive operations
- [ ] Incident response plan documented
- [ ] Regular security audits scheduled

## Recommended Security Architecture

### Backend Service (Required)

```
┌─────────────┐      HTTPS      ┌──────────────┐      OAuth/API      ┌─────────────┐
│   Browser   │ ←──────────────→ │   Backend    │ ←─────────────────→ │ QuickBooks  │
│  (Frontend) │   Session Cookie │   Service    │   Client Secret     │   Online    │
└─────────────┘                  └──────────────┘                     └─────────────┘
      │                                  │
      │                                  │
      └──── No Secrets ────────────────→ └──── Encrypted Token Storage
                                         └──── Session Management
                                         └──── Input Validation
                                         └──── Rate Limiting
```

### Technology Recommendations

**Backend Frameworks**:
- Node.js: Express.js with Helmet, express-session
- Python: Flask/Django with proper session middleware
- Java: Spring Boot with Spring Security
- .NET: ASP.NET Core with Identity

**Secret Management**:
- AWS Secrets Manager
- Azure Key Vault
- Google Cloud Secret Manager
- HashiCorp Vault
- Environment variables (development only)

**Session Storage**:
- Redis (with encryption)
- Encrypted database table
- Server-side session stores

**Additional Libraries**:
- `helmet` - Security headers (Node.js)
- `express-rate-limit` - Rate limiting (Node.js)
- `express-validator` - Input validation (Node.js)
- `crypto` - Cryptographic operations
- `jsonwebtoken` - JWT handling (if used)

## Dependency Security

### Regular Updates

Keep all dependencies updated to patch security vulnerabilities:

```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# For breaking changes
npm audit fix --force
```

### Dependency Scanning

Enable automated dependency scanning:
- GitHub Dependabot
- Snyk
- WhiteSource Bolt
- npm audit in CI/CD pipeline

### Minimal Dependencies

Only include necessary dependencies:
- Review each dependency before adding
- Remove unused dependencies regularly
- Prefer well-maintained, popular packages
- Check for known vulnerabilities before installing

## Security Headers

Implement these security headers in your backend:

```javascript
// Express.js example with Helmet
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));
```

## CORS Configuration

Properly configure CORS to prevent unauthorized access:

```javascript
const cors = require('cors');

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

## Environment Variables

Never commit `.env` files. Required environment variables:

```bash
# .env.example
QB_CLIENT_ID=your_client_id
QB_CLIENT_SECRET=your_client_secret
QB_REDIRECT_URI=https://yourdomain.com/callback
QB_ENVIRONMENT=sandbox

SESSION_SECRET=generate_random_secret_here
DATABASE_URL=postgresql://user:pass@host:5432/db
REDIS_URL=redis://host:6379

# Add to .gitignore
echo ".env" >> .gitignore
echo ".env.local" >> .gitignore
echo ".env.*.local" >> .gitignore
```

## Incident Response

If a security breach occurs:

1. **Immediate Actions**:
   - Revoke all compromised credentials immediately
   - Rotate all API keys and secrets
   - Block suspicious IP addresses
   - Invalidate all active sessions

2. **Investigation**:
   - Review audit logs
   - Identify scope of breach
   - Determine data affected
   - Document timeline

3. **Remediation**:
   - Fix vulnerability
   - Deploy security patch
   - Notify affected users (if required)
   - Report to relevant authorities (if required)

4. **Post-Incident**:
   - Conduct post-mortem analysis
   - Update security procedures
   - Implement additional monitoring
   - Train team on lessons learned

## Compliance Considerations

### PCI DSS (if processing payments)
- Never store full card numbers
- Implement tokenization
- Use PCI-compliant service providers

### GDPR (if handling EU data)
- Implement data deletion capabilities
- Provide data export functionality
- Obtain proper consent
- Document data processing activities

### SOC 2 (for enterprise customers)
- Implement access controls
- Enable audit logging
- Document security procedures
- Regular security assessments

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP API Security Project](https://owasp.org/www-project-api-security/)
- [OAuth 2.0 Security Best Practices](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-security-topics)
- [QuickBooks OAuth 2.0 Guide](https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0)
- [CWE Top 25 Most Dangerous Software Weaknesses](https://cwe.mitre.org/top25/)

## Security Contact

For security concerns or questions:
- Create a [private security advisory](https://github.com/nexusct/quickbooks-online-mcp/security/advisories/new)
- Email: [To be configured by repository owner]

## Acknowledgments

We appreciate the security research community's efforts in identifying and responsibly disclosing vulnerabilities. Security researchers who report valid vulnerabilities will be credited in our release notes (unless they prefer to remain anonymous).

---

**Last Updated**: August 17, 2026

This security policy is subject to change. Please check back regularly for updates.

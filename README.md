# QuickBooks Online MCP

A Model Context Protocol (MCP) server for managing QuickBooks Online operations with a browser-based authentication GUI.

## ⚠️ Security Notice

**This is a demonstration implementation**. Before using in production:

1. **Never store tokens in localStorage** - Use secure backend services
2. **Implement proper OAuth flow on backend** - Frontend should only handle redirects
3. **Use HttpOnly, Secure, SameSite cookies** - For session management
4. **Never expose client secrets to frontend** - Keep credentials server-side
5. **Review [SECURITY.md](SECURITY.md)** - For detailed security guidelines

## Features

- OAuth 2.0 authentication flow with QuickBooks Online
- CSRF protection using cryptographically secure state parameters
- Token expiry validation
- Support for multiple QuickBooks entity types:
  - Customers, Vendors, Employees
  - Invoices, Bills, Payments
  - Purchase Orders, Sales Receipts
  - Accounts, Items
- CRUD operations (Create, Read, Update, Delete)
- QuickBooks Query Language (QQL) support
- Financial reports generation

## Prerequisites

- Node.js 18.x or higher
- A QuickBooks Online Developer account
- QuickBooks Online App credentials (Client ID and Client Secret)

## Installation

1. Clone this repository:
```bash
git clone https://github.com/nexusct/quickbooks-online-mcp.git
cd quickbooks-online-mcp
```

2. Install dependencies:
```bash
npm install
```

3. Set up your QuickBooks Online App:
   - Go to [Intuit Developer Portal](https://developer.intuit.com/)
   - Create a new app or use an existing one
   - Configure the Redirect URI (e.g., `http://localhost:3000/callback`)
   - Note your Client ID and Client Secret

## Configuration

### Environment Variables

Create a `.env` file in the project root (never commit this file):

```env
# QuickBooks OAuth Credentials
QB_CLIENT_ID=your_client_id_here
QB_CLIENT_SECRET=your_client_secret_here
QB_REDIRECT_URI=http://localhost:3000/callback
QB_ENVIRONMENT=sandbox

# For production use
# QB_ENVIRONMENT=production
```

### Secure Configuration Best Practices

- **Never commit credentials** to version control
- Use environment variables or secure secret management
- Rotate credentials regularly
- Use different credentials for development and production
- Enable IP allowlisting in QuickBooks App settings when possible

## Usage

### Basic Setup

```javascript
const QuickBooksMCP = require('./quickbooks_mcp.js');

const qbo = new QuickBooksMCP();

// Set credentials (in production, load from secure backend)
qbo.setAuthCredentials(
  process.env.QB_CLIENT_ID,
  process.env.QB_CLIENT_SECRET,
  process.env.QB_REDIRECT_URI,
  'sandbox'
);

// Generate OAuth URL
const authUrl = qbo.generateAuthUrl();
console.log('Authorize at:', authUrl);
```

### OAuth Flow

1. **Generate Authorization URL**:
```javascript
const authUrl = qbo.generateAuthUrl();
// Redirect user to this URL
```

2. **Handle OAuth Callback**:
```javascript
// After user authorizes, QuickBooks redirects with code and state
const code = 'auth_code_from_callback';
const state = 'state_from_callback';

// CRITICAL: Verify state to prevent CSRF attacks
if (qbo.verifyOAuthState(state)) {
  // Exchange code for tokens (backend operation)
  // Set tokens (never do this in production frontend)
  qbo.setTokens(accessToken, refreshToken, expiryDate);
}
```

3. **Check Token Status**:
```javascript
const status = qbo.getAuthStatus();
console.log('Authenticated:', status.isAuthenticated);
console.log('Token expired:', status.tokenExpired);

// Refresh if needed
if (status.tokenExpired) {
  qbo.refreshToken();
}
```

### Entity Operations

#### Create a Customer
```javascript
qbo.setOperation('create');
qbo.setEntityType('customer');
qbo.setInputData(JSON.stringify({
  DisplayName: "John Doe",
  PrimaryEmailAddr: { Address: "john@example.com" },
  PrimaryPhone: { FreeFormNumber: "(555) 123-4567" }
}));

const result = qbo.executeOperation();
```

#### Read an Invoice
```javascript
qbo.setOperation('read');
qbo.setEntityType('invoice');
qbo.setEntityId('123');

const invoice = qbo.executeOperation();
```

#### Query Customers
```javascript
qbo.setOperation('query');
qbo.setQueryInput('SELECT * FROM Customer WHERE Active = true MAXRESULTS 10');

const customers = qbo.executeOperation();
```

#### Generate Profit & Loss Report
```javascript
qbo.setOperation('report');
qbo.setReportType('ProfitAndLoss');
qbo.setReportOptions(JSON.stringify({
  startDate: '2024-01-01',
  endDate: '2024-12-31'
}));

const report = qbo.executeOperation();
```

## Supported Entity Types

- `account` - Chart of Accounts
- `bill` - Bills from vendors
- `billpayment` - Bill payments
- `customer` - Customer records
- `employee` - Employee records
- `estimate` - Sales estimates/quotes
- `invoice` - Customer invoices
- `item` - Products and services
- `payment` - Customer payments
- `purchaseorder` - Purchase orders
- `salesreceipt` - Sales receipts
- `vendor` - Vendor records

## Supported Report Types

- `ProfitAndLoss` - Income statement
- `BalanceSheet` - Balance sheet
- `CashFlow` - Cash flow statement
- `TrialBalance` - Trial balance
- `GeneralLedger` - General ledger
- `VendorBalance` - Vendor balance summary
- `CustomerBalance` - Customer balance summary
- `AgedReceivables` - Accounts receivable aging
- `AgedPayables` - Accounts payable aging
- `ItemSales` - Sales by item

## Error Handling

```javascript
const result = qbo.executeOperation();

if (result === null) {
  const error = qbo.getLastError();
  console.error('Operation failed:', error);
} else {
  const success = qbo.getSuccessMessage();
  console.log(success, result);
}
```

## Security Considerations

### Current Implementation Limitations

This is a **client-side demonstration** with the following security limitations:

1. ❌ Tokens stored in browser localStorage (insecure)
2. ❌ Client secret exposed to frontend (critical vulnerability)
3. ❌ No backend validation of OAuth flows
4. ❌ No encryption of sensitive data at rest
5. ❌ Limited rate limiting and abuse prevention

### Production Requirements

For production deployment, you **must** implement:

1. ✅ **Backend OAuth Service**
   - Handle all OAuth flows server-side
   - Store tokens in encrypted database
   - Use session cookies (HttpOnly, Secure, SameSite)

2. ✅ **Secret Management**
   - Keep client ID/secret on backend only
   - Use environment variables or secret managers (AWS Secrets Manager, Azure Key Vault, etc.)
   - Rotate credentials regularly

3. ✅ **Token Security**
   - Never send tokens to frontend
   - Implement token refresh on backend
   - Use short-lived access tokens

4. ✅ **Additional Security**
   - Implement CORS policies
   - Add rate limiting
   - Use HTTPS everywhere
   - Implement request signing
   - Add audit logging
   - Enable IP allowlisting

5. ✅ **Authentication & Authorization**
   - Verify user identity before OAuth flows
   - Implement proper session management
   - Add multi-factor authentication
   - Validate all inputs server-side

See [SECURITY.md](SECURITY.md) for detailed security guidelines and vulnerability reporting.

## API Reference

### Authentication Methods

- `setAuthCredentials(clientId, clientSecret, redirectUri, environment, realmId)` - Set OAuth credentials
- `generateAuthUrl()` - Generate OAuth authorization URL with CSRF protection
- `verifyOAuthState(state)` - Verify OAuth state parameter to prevent CSRF
- `setTokens(accessToken, refreshToken, expiryDate)` - Set OAuth tokens (backend only)
- `refreshToken()` - Refresh expired access token
- `isTokenExpired()` - Check if access token is expired
- `getAuthStatus()` - Get authentication status
- `clearAuthInfo()` - Clear all authentication data

### Operation Methods

- `setOperation(operation)` - Set operation type: `create`, `read`, `update`, `delete`, `query`, `report`
- `setEntityType(type)` - Set QuickBooks entity type
- `setEntityId(id)` - Set entity ID for read operations
- `setInputData(json)` - Set JSON input data for create/update/delete
- `setQueryInput(query)` - Set QQL query string
- `setReportType(type)` - Set report type
- `setReportOptions(json)` - Set report options (dates, filters)
- `executeOperation()` - Execute the configured operation

### Utility Methods

- `getLastError()` - Get last error message
- `getSuccessMessage()` - Get last success message
- `getResults()` - Get last operation results
- `saveAuthInfo()` - Save auth info to localStorage (demo only)
- `loadSavedAuth()` - Load saved auth info from localStorage
- `isAuthenticated()` - Check if authenticated

## Development

### Running Tests

```bash
npm test
```

### Linting

```bash
npm run lint
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please review [SECURITY.md](SECURITY.md) before contributing security-related changes.

## License

MIT License - see LICENSE file for details

## Resources

- [QuickBooks Online API Documentation](https://developer.intuit.com/app/developer/qbo/docs/api/accounting/most-commonly-used/account)
- [OAuth 2.0 Guide](https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0)
- [QuickBooks Sandbox](https://developer.intuit.com/app/developer/qbo/docs/develop/sandboxes)
- [MCP Documentation](https://modelcontextprotocol.io/)

## Support

For issues and questions:
- GitHub Issues: [https://github.com/nexusct/quickbooks-online-mcp/issues](https://github.com/nexusct/quickbooks-online-mcp/issues)
- Security Issues: See [SECURITY.md](SECURITY.md) for responsible disclosure

## Changelog

### [Unreleased]
- Added CSRF protection with secure OAuth state validation
- Added token expiry checking
- Removed console logging of sensitive data
- Added security warnings about localStorage usage
- Improved error handling
- Added clearAuthInfo method

### [1.0.0] - Initial Release
- Basic QuickBooks Online MCP implementation
- OAuth 2.0 authentication flow
- CRUD operations for common entities
- Query and reporting capabilities

// QuickBooks Online MCP (Managed Chatbot Program)
// This script helps interact with QuickBooks Online via the Setup GUI
// 
// SECURITY NOTE: This is a client-side implementation for demonstration purposes.
// In production, implement a secure backend service to handle OAuth flows and token management.

class QuickBooksMCP {
  constructor() {
    this.authInfo = {
      clientId: '',
      clientSecret: '',
      redirectUri: '',
      environment: 'sandbox', // or 'production'
      realmId: '',
      accessToken: '',
      refreshToken: '',
      tokenExpiryDate: '',
      isAuthenticated: false
    };
    
    this.oauthState = null;
    this.stateVerified = false;
    
    this.activeTab = 'authentication';
    this.selectedOperation = 'create';
    this.selectedEntityType = 'customer';
    this.entityId = '';
    this.inputData = '{\n  \n}';
    this.queryInput = 'SELECT * FROM Customer MAXRESULTS 5';
    this.reportType = 'ProfitAndLoss';
    this.reportOptions = '{\n  "startDate": "2023-01-01",\n  "endDate": "2023-12-31"\n}';
    
    this.results = null;
    this.error = null;
    this.successMessage = null;
  }

  // Authentication Methods
  setAuthCredentials(clientId, clientSecret, redirectUri, environment = 'sandbox', realmId = '') {
    this.authInfo.clientId = clientId;
    this.authInfo.clientSecret = clientSecret;
    this.authInfo.redirectUri = redirectUri;
    this.authInfo.environment = environment;
    this.authInfo.realmId = realmId;
    
    return true;
  }
  
  saveAuthInfo() {
    try {
      // WARNING: localStorage is NOT secure for storing sensitive tokens
      // Production applications MUST use:
      // 1. Secure backend services for OAuth flows
      // 2. HttpOnly, Secure, SameSite cookies for session management
      // 3. Backend token storage with encryption at rest
      // 4. Never expose clientSecret or tokens to the frontend
      
      const authToSave = {
        clientId: this.authInfo.clientId,
        redirectUri: this.authInfo.redirectUri,
        environment: this.authInfo.environment,
        realmId: this.authInfo.realmId,
        isAuthenticated: this.authInfo.isAuthenticated,
        tokenExpiryDate: this.authInfo.tokenExpiryDate
      };
      
      localStorage.setItem('qbo_auth', JSON.stringify(authToSave));
      this.successMessage = 'Authentication information saved! You need to complete the OAuth flow to get tokens.';
      return true;
    } catch (err) {
      this.error = `Error saving authentication: ${err.message}`;
      return false;
    }
  }
  
  generateAuthUrl() {
    if (!this.authInfo.clientId || !this.authInfo.redirectUri) {
      this.error = 'Client ID and Redirect URI are required';
      return null;
    }
    
    const scopes = 'com.intuit.quickbooks.accounting';
    
    // Generate cryptographically secure random state for CSRF protection
    this.oauthState = this.generateSecureState();
    this.stateVerified = false;
    
    // Store state in sessionStorage (still not ideal for production, but better than nothing)
    try {
      sessionStorage.setItem('qbo_oauth_state', this.oauthState);
    } catch (err) {
      this.error = 'Unable to store OAuth state. Please enable sessionStorage.';
      return null;
    }
    
    const authUrl = `https://appcenter.intuit.com/connect/oauth2?client_id=${this.authInfo.clientId}&redirect_uri=${encodeURIComponent(this.authInfo.redirectUri)}&scope=${encodeURIComponent(scopes)}&response_type=code&state=${this.oauthState}`;
    
    this.successMessage = 'Authorization URL generated. Open this URL to authorize the application.';
    
    return authUrl;
  }
  
  generateSecureState() {
    // Generate cryptographically secure random state
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const array = new Uint8Array(32);
      crypto.getRandomValues(array);
      return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    }
    // Fallback for older browsers (less secure, but better than Math.random)
    return Array.from({length: 32}, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }
  
  verifyOAuthState(returnedState) {
    // Verify the state parameter to prevent CSRF attacks
    const storedState = sessionStorage.getItem('qbo_oauth_state');
    
    if (!storedState || storedState !== returnedState) {
      this.error = 'OAuth state verification failed. Possible CSRF attack.';
      this.stateVerified = false;
      return false;
    }
    
    this.stateVerified = true;
    sessionStorage.removeItem('qbo_oauth_state');
    return true;
  }

  setTokens(accessToken, refreshToken, expiryDate) {
    // WARNING: This method should NEVER be used in production
    // Tokens must be handled by a secure backend service
    // Frontend should only receive session cookies
    
    if (!this.stateVerified) {
      this.error = 'OAuth state not verified. Cannot set tokens.';
      return false;
    }
    
    this.authInfo.accessToken = accessToken;
    this.authInfo.refreshToken = refreshToken;
    this.authInfo.tokenExpiryDate = expiryDate;
    this.authInfo.isAuthenticated = true;
    
    this.saveAuthInfo();
    
    this.successMessage = 'Tokens set successfully!';
    return true;
  }
  
  isTokenExpired() {
    if (!this.authInfo.tokenExpiryDate) {
      return true;
    }
    
    try {
      const expiryDate = new Date(this.authInfo.tokenExpiryDate);
      const now = new Date();
      // Consider token expired 5 minutes before actual expiry
      const bufferMs = 5 * 60 * 1000;
      return (expiryDate.getTime() - bufferMs) <= now.getTime();
    } catch (err) {
      return true;
    }
  }
  
  refreshToken() {
    // This is a stub - in a real implementation, you would call the Intuit refresh token endpoint
    // SECURITY: Token refresh MUST happen on the backend, never expose refresh tokens to frontend
    
    if (!this.authInfo.refreshToken) {
      this.error = 'No refresh token available';
      return false;
    }

    // Simulate token refresh
    const newAccessToken = 'refreshed_' + Math.random().toString(36).substring(2, 15);
    const expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 1);
    
    this.authInfo.accessToken = newAccessToken;
    this.authInfo.tokenExpiryDate = expiryDate.toISOString();
    this.authInfo.isAuthenticated = true;
    
    this.saveAuthInfo();
    
    this.successMessage = 'Token refreshed successfully!';
    return true;
  }
  
  // Entity Operation Methods
  setOperation(operation) {
    if (['create', 'read', 'update', 'delete', 'query', 'report'].includes(operation)) {
      this.selectedOperation = operation;
      return true;
    }
    this.error = `Unsupported operation: ${operation}`;
    console.error(this.error);
    return false;
  }
  
  setEntityType(entityType) {
    const validTypes = [
      "account", "bill", "billpayment", "customer", "employee", "estimate", 
      "invoice", "item", "payment", "purchaseorder", "salesreceipt", "vendor"
    ];
    
    if (validTypes.includes(entityType)) {
      this.selectedEntityType = entityType;
      return true;
    }
    
    this.error = `Unsupported entity type: ${entityType}`;
    console.error(this.error);
    return false;
  }
  
  setEntityId(id) {
    this.entityId = id;
    return true;
  }
  
  setInputData(jsonData) {
    try {
      // Validate JSON
      const parsed = JSON.parse(jsonData);
      this.inputData = jsonData;
      return true;
    } catch (e) {
      this.error = `Invalid JSON data: ${e.message}`;
      console.error(this.error);
      return false;
    }
  }
  
  setQueryInput(query) {
    this.queryInput = query;
    return true;
  }
  
  setReportType(reportType) {
    const validReports = [
      "ProfitAndLoss", "BalanceSheet", "CashFlow", "TrialBalance", 
      "GeneralLedger", "VendorBalance", "CustomerBalance", 
      "AgedReceivables", "AgedPayables", "ItemSales"
    ];
    
    if (validReports.includes(reportType)) {
      this.reportType = reportType;
      return true;
    }
    
    this.error = `Unsupported report type: ${reportType}`;
    console.error(this.error);
    return false;
  }
  
  setReportOptions(jsonOptions) {
    try {
      // Validate JSON
      const parsed = JSON.parse(jsonOptions);
      this.reportOptions = jsonOptions;
      return true;
    } catch (e) {
      this.error = `Invalid JSON options: ${e.message}`;
      console.error(this.error);
      return false;
    }
  }
  
  // Execute Operations
  executeOperation() {
    if (!this.authInfo.isAuthenticated && this.authInfo.accessToken === '') {
      this.error = 'Authentication required. Please complete the authentication process first.';
      return null;
    }
    
    // Check token expiry before operations
    if (this.isTokenExpired()) {
      this.error = 'Access token has expired. Please refresh your token or re-authenticate.';
      return null;
    }
    
    try {
      let operationParams = {};
      
      switch(this.selectedOperation) {
        case 'create':
        case 'update':
          operationParams = {
            operation: this.selectedOperation,
            entityType: this.selectedEntityType,
            data: JSON.parse(this.inputData)
          };
          break;
        
        case 'read':
          if (!this.entityId) {
            throw new Error('Entity ID is required for read operations');
          }
          operationParams = {
            operation: 'read',
            entityType: this.selectedEntityType,
            entityId: this.entityId
          };
          break;
          
        case 'delete':
          operationParams = {
            operation: 'delete',
            entityType: this.selectedEntityType,
            data: JSON.parse(this.inputData)
          };
          break;
          
        case 'query':
          operationParams = {
            operation: 'query',
            query: this.queryInput
          };
          break;
          
        case 'report':
          operationParams = {
            operation: 'report',
            reportType: this.reportType,
            reportOptions: JSON.parse(this.reportOptions)
          };
          break;
          
        default:
          throw new Error(`Unsupported operation: ${this.selectedOperation}`);
      }
      
      // Simulate API response - in a real implementation, this would call the QBO API
      this.results = this.generateMockResponse(operationParams);
      this.successMessage = 'Operation executed successfully!';
      
      return this.results;
    } catch (err) {
      this.error = `Error executing operation: ${err.message}`;
      return null;
    }
  }
  
  // Helper method to generate mock responses
  generateMockResponse(params) {
    const { operation, entityType, entityId, data } = params;
    
    switch(operation) {
      case 'create':
        return {
          [entityType]: {
            ...data,
            Id: Math.floor(Math.random() * 10000).toString(),
            SyncToken: "0",
            MetaData: {
              CreateTime: new Date().toISOString(),
              LastUpdatedTime: new Date().toISOString()
            }
          },
          time: new Date().toISOString()
        };
        
      case 'read':
        let mockData = {};
        if (entityType === 'customer') {
          mockData = {
            DisplayName: "Sample Customer",
            PrimaryPhone: { FreeFormNumber: "(555) 555-5555" },
            PrimaryEmailAddr: { Address: "customer@example.com" }
          };
        } else if (entityType === 'invoice') {
          mockData = {
            DocNumber: "INV-1001",
            TotalAmt: 100.00,
            CustomerRef: { value: "123", name: "Sample Customer" }
          };
        }
        
        return {
          [entityType]: {
            Id: entityId,
            SyncToken: "0",
            ...mockData,
            MetaData: {
              CreateTime: new Date().toISOString(),
              LastUpdatedTime: new Date().toISOString()
            }
          },
          time: new Date().toISOString()
        };
        
      case 'update':
        return {
          [entityType]: {
            ...data,
            SyncToken: (parseInt(data.SyncToken || "0") + 1).toString(),
            MetaData: {
              CreateTime: new Date(Date.now() - 86400000).toISOString(),
              LastUpdatedTime: new Date().toISOString()
            }
          },
          time: new Date().toISOString()
        };
        
      case 'delete':
        return {
          [entityType]: {
            Id: data.Id,
            status: "Deleted"
          },
          time: new Date().toISOString()
        };
        
      case 'query':
        // Extract entity type from query
        const queryEntityMatch = params.query.match(/from\\s+(\\w+)/i);
        const queryEntityType = queryEntityMatch ? queryEntityMatch[1] : 'Entity';
        
        return {
          QueryResponse: {
            [queryEntityType]: [
              { Id: "101", DisplayName: "Sample Result 1" },
              { Id: "102", DisplayName: "Sample Result 2" }
            ],
            startPosition: 1,
            maxResults: 2,
            totalCount: 2
          },
          time: new Date().toISOString()
        };
        
      case 'report':
        return {
          Header: {
            ReportName: params.reportType,
            Time: new Date().toISOString(),
            ReportBasis: "Accrual",
            StartPeriod: params.reportOptions.startDate || "2023-01-01",
            EndPeriod: params.reportOptions.endDate || "2023-12-31",
            Currency: "USD"
          },
          Columns: {
            Column: [
              { ColTitle: "Name", ColType: "String" },
              { ColTitle: "Amount", ColType: "Amount" }
            ]
          },
          Rows: {
            Row: [
              {
                ColData: [
                  { value: "Revenue" },
                  { value: "15000.00" }
                ]
              },
              {
                ColData: [
                  { value: "Expenses" },
                  { value: "7500.00" }
                ]
              }
            ]
          },
          Summary: {
            TotalAmount: "7500.00"
          }
        };
        
      default:
        return { message: "Operation not supported" };
    }
  }
  
  // Helper methods
  getLastError() {
    return this.error;
  }
  
  getSuccessMessage() {
    return this.successMessage;
  }
  
  getResults() {
    return this.results;
  }
  
  loadSavedAuth() {
    try {
      const savedAuth = localStorage.getItem('qbo_auth');
      if (savedAuth) {
        this.authInfo = JSON.parse(savedAuth);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error loading saved auth:', err);
      return false;
    }
  }
  
  isAuthenticated() {
    return this.authInfo.isAuthenticated;
  }
  
  getAuthStatus() {
    return {
      isAuthenticated: this.authInfo.isAuthenticated,
      tokenExpiry: this.authInfo.tokenExpiryDate,
      tokenExpired: this.isTokenExpired(),
      environment: this.authInfo.environment,
      clientId: this.authInfo.clientId ? '[REDACTED]' : null,
      redirectUri: this.authInfo.redirectUri,
    };
  }
  
  clearAuthInfo() {
    // Clear all authentication data
    this.authInfo = {
      clientId: '',
      clientSecret: '',
      redirectUri: '',
      environment: 'sandbox',
      realmId: '',
      accessToken: '',
      refreshToken: '',
      tokenExpiryDate: '',
      isAuthenticated: false
    };
    
    this.oauthState = null;
    this.stateVerified = false;
    
    try {
      localStorage.removeItem('qbo_auth');
      sessionStorage.removeItem('qbo_oauth_state');
    } catch (err) {
      // Ignore errors
    }
    
    return true;
  }
}

// Export for use in Node.js or browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = QuickBooksMCP;
}
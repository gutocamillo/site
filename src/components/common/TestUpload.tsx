import { useEffect, useState } from 'react';
import { storage } from '../../config/firebase';
import { ref, uploadBytes } from 'firebase/storage';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { AlertTriangle, CheckCircle, XCircle, Shield } from 'lucide-react';

const TestUpload = () => {
  const { user } = useAuth();
  const [testResult, setTestResult] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isCheckingRole, setIsCheckingRole] = useState<boolean>(true);

  useEffect(() => {
    const checkUserRole = () => {
      if (!user?.uid) {
        setTestResult('User not logged in');
        setIsCheckingRole(false);
        return;
      }

      // Check if user has admin role
      if (user.role === 'admin') {
        setIsAdmin(true);
        setTestResult('✅ Admin role verified. Ready to test upload.');
      } else {
        setIsAdmin(false);
        setTestResult(`❌ Access denied. Current role: ${user.role}. Admin role required for storage access test.`);
      }
      setIsCheckingRole(false);
    };

    checkUserRole();
  }, [user]);

  const testUpload = async () => {
    if (!user?.uid) {
      setTestResult('❌ User not logged in');
      return;
    }

    if (!isAdmin) {
      setTestResult('❌ Upload test skipped: Admin privileges required');
      toast.error('Apenas administradores podem executar o teste de upload');
      return;
    }

    try {
      console.log('Starting test upload with user:', {
        uid: user.uid,
        role: user.role,
        displayName: user.displayName
      });

      setTestResult('🔄 Testing upload permissions...');

      const storageRef = ref(storage, 'test-uploads/test.txt');
      const metadata = {
        contentType: 'text/plain',
        customMetadata: {
          uploadedBy: user.uid,
          uploadedByRole: user.role,
          uploadedByName: user.displayName || '',
          testUpload: 'true'
        }
      };

      console.log('Test Upload Debug Info:', {
        user,
        metadata
      });

      const file = new Blob(['Hello, Firebase Storage!'], { type: 'text/plain' });
      await uploadBytes(storageRef, file, metadata);
      
      setTestResult('✅ Test upload successful! Storage access is working correctly.');
      toast.success('Test upload completed successfully');
    } catch (error: any) {
      console.error('Test upload failed:', error);
      const errorMessage = `❌ Test upload failed: ${error.message}\nUser Role: ${user.role}\nUID: ${user.uid}`;
      setTestResult(errorMessage);
      toast.error(`Upload test failed: ${error.message}`);
    }
  };

  const getStatusIcon = () => {
    if (isCheckingRole) {
      return <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600"></div>;
    }
    
    if (!user?.uid) {
      return <XCircle className="w-5 h-5 text-red-500" />;
    }
    
    if (isAdmin) {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    }
    
    return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
  };

  const getStatusColor = () => {
    if (isCheckingRole) return 'bg-blue-50 text-blue-800 border-blue-200';
    if (!user?.uid) return 'bg-red-50 text-red-800 border-red-200';
    if (isAdmin && testResult.includes('successful')) return 'bg-green-50 text-green-800 border-green-200';
    if (isAdmin) return 'bg-blue-50 text-blue-800 border-blue-200';
    return 'bg-yellow-50 text-yellow-800 border-yellow-200';
  };

  return (
    <div className="p-4 border rounded-lg bg-white shadow-sm">
      <div className="flex items-center mb-4">
        <Shield className="w-5 h-5 text-primary-600 mr-2" />
        <h3 className="text-lg font-semibold">Storage Access Test</h3>
      </div>
      
      {/* Role Status */}
      <div className={`p-3 rounded-md border mb-4 ${getStatusColor()}`}>
        <div className="flex items-center mb-2">
          {getStatusIcon()}
          <span className="ml-2 font-medium">
            {isCheckingRole ? 'Checking permissions...' : 
             !user?.uid ? 'Not authenticated' :
             isAdmin ? 'Admin access verified' : 'Insufficient permissions'}
          </span>
        </div>
        {user && (
          <div className="text-sm">
            <p>User: {user.displayName}</p>
            <p>Role: {user.role}</p>
            <p>UID: {user.uid}</p>
          </div>
        )}
      </div>

      {/* Test Button */}
      <button
        onClick={testUpload}
        disabled={!isAdmin || isCheckingRole}
        className={`w-full py-2 px-4 rounded-md font-medium transition-colors ${
          isAdmin && !isCheckingRole
            ? 'bg-primary-600 text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {isCheckingRole ? 'Checking permissions...' : 
         !user?.uid ? 'Login required' :
         !isAdmin ? 'Admin access required' : 'Test Storage Upload'}
      </button>

      {/* Test Results */}
      {testResult && (
        <div className={`mt-4 p-3 rounded-md border ${getStatusColor()}`}>
          <p className="font-medium">
            {testResult.includes('successful') ? 'Success!' : 
             testResult.includes('denied') || testResult.includes('failed') ? 'Error' : 'Status'}
          </p>
          <pre className="whitespace-pre-wrap text-sm mt-1">
            {testResult}
          </pre>
        </div>
      )}

      {/* Help Text */}
      {!isAdmin && user?.uid && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> This test requires administrator privileges to access Firebase Storage. 
            Contact an administrator if you need to test storage functionality.
          </p>
        </div>
      )}
    </div>
  );
};

export default TestUpload;
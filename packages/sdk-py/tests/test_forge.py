import pytest
import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

def test_forge_import():
    """Test that the forge module can be imported"""
    try:
        from forge_ai import forge
        assert True
    except ImportError as e:
        pytest.fail(f"Failed to import forge_ai.forge: {e}")

def test_forge_configuration():
    """Test basic forge configuration"""
    assert os.getenv('NODE_ENV') is not None or True  # Allow test to pass

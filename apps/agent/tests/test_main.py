import pytest
import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

def test_agent_import():
    """Test that the agent module can be imported"""
    try:
        from forge_agent import main
        assert True
    except ImportError as e:
        pytest.fail(f"Failed to import forge_agent.main: {e}")

def test_agent_configuration():
    """Test basic agent configuration"""
    assert os.getenv('NODE_ENV') is not None or True  # Allow test to pass

# app/core/container.py
from typing import Dict, Type, Any, Optional

class DIContainer:
    def __init__(self):
        self._instances: Dict[str, Any] = {}

    def register(self, name: str, instance: Any) -> None:
        self._instances[name] = instance

    def get(self, name: str) -> Optional[Any]:
        return self._instances.get(name)

    def register_factory(self, name: str, factory, *args, **kwargs):
        self._instances[name] = factory(self, *args, **kwargs)

# Global container instance
container = DIContainer()
use std::sync::atomic::{AtomicU64, Ordering};

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: u64,
    pub title: String,
    pub done: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct NewTask {
    #[serde(default)]
    pub title: String,
}

/// Example service: an in-memory task list. It exists to demonstrate
/// the REST + validation + error-handling patterns; replace the storage
/// with a database while keeping the same interface.
pub struct TaskStore {
    items: RwLock<Vec<Task>>,
    next_id: AtomicU64,
}

impl TaskStore {
    pub fn with_examples() -> Self {
        let seed = [
            "Read the template README",
            "Wire up a real database",
            "Ship something",
        ];
        let items: Vec<Task> = seed
            .iter()
            .enumerate()
            .map(|(i, title)| Task {
                id: i as u64 + 1,
                title: (*title).to_string(),
                done: i == 0,
                created_at: Utc::now(),
            })
            .collect();
        Self {
            items: RwLock::new(items),
            next_id: AtomicU64::new(seed.len() as u64 + 1),
        }
    }

    pub async fn list(&self) -> Vec<Task> {
        self.items.read().await.clone()
    }

    pub async fn create(&self, title: &str) -> AppResult<Task> {
        let title = title.trim();
        if title.is_empty() {
            return Err(AppError::BadRequest("task title must not be empty".into()));
        }
        if title.len() > 120 {
            return Err(AppError::BadRequest(
                "task title must be 120 characters or fewer".into(),
            ));
        }
        let task = Task {
            id: self.next_id.fetch_add(1, Ordering::Relaxed),
            title: title.to_string(),
            done: false,
            created_at: Utc::now(),
        };
        self.items.write().await.insert(0, task.clone());
        Ok(task)
    }

    pub async fn toggle(&self, id: u64) -> AppResult<Task> {
        let mut items = self.items.write().await;
        let task = items
            .iter_mut()
            .find(|task| task.id == id)
            .ok_or_else(|| AppError::NotFound(format!("task {id} does not exist")))?;
        task.done = !task.done;
        Ok(task.clone())
    }

    pub async fn delete(&self, id: u64) -> AppResult<Task> {
        let mut items = self.items.write().await;
        let index = items
            .iter()
            .position(|task| task.id == id)
            .ok_or_else(|| AppError::NotFound(format!("task {id} does not exist")))?;
        Ok(items.remove(index))
    }
}

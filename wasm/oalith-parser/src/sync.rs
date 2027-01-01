//! Two PCs sharing one task. The clocks, the edits and the merge are Oalith's
//! own (`oalith_core`). This file only replays what happened on the page: who
//! edited what and when, and when the two PCs could reach each other.

use oalith_core::{Change, Clock, Hlc, Op, TaskState, apply};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use uuid::Uuid;

#[derive(Deserialize)]
#[serde(untagged)]
enum Event {
    Edit { pc: usize, at: i64, change: Change },
    /// Both PCs exchange everything the other hasn't seen.
    Meet { at: i64 },
}

#[derive(Serialize)]
struct View<'a> {
    title: &'a str,
    priority: oalith_core::Priority,
    deadline: Option<String>,
    done: bool,
    /// Edits the other PC hasn't seen yet.
    waiting: usize,
    /// Which PC wrote each field, and when.
    clocks: BTreeMap<&'static str, (usize, i64)>,
}

struct Pc {
    id: Uuid,
    clock: Clock,
    state: TaskState,
    log: Vec<Op>,
}

impl Pc {
    fn new(id: Uuid, task: Uuid) -> Self {
        Self { id, clock: Clock::new(id), state: TaskState::stub(task), log: Vec::new() }
    }

    fn edit(&mut self, at: i64, change: Change, op_id: Uuid) {
        let hlc: Hlc = self.clock.now(at);
        let op = Op { op_id, task_id: self.state.task.id, device_id: self.id, hlc, change, server_seq: None };
        apply(&mut self.state, &op);
        self.log.push(op);
    }

    fn receive(&mut self, ops: &[Op], at: i64) {
        for op in ops {
            if self.log.iter().any(|known| known.op_id == op.op_id) {
                continue;
            }
            self.clock.recv(&op.hlc, at);
            apply(&mut self.state, op);
            self.log.push(op.clone());
        }
    }
}

pub fn replay(json: &[u8]) -> Option<Vec<u8>> {
    let events: Vec<Event> = serde_json::from_slice(json).ok()?;
    let task = Uuid::from_u128(1);
    let mut pcs = [Pc::new(Uuid::from_u128(10), task), Pc::new(Uuid::from_u128(11), task)];

    for (i, event) in events.into_iter().enumerate() {
        match event {
            Event::Edit { pc, at, change } => {
                pcs.get_mut(pc)?.edit(at, change, Uuid::from_u128(100 + i as u128));
            }
            Event::Meet { at } => {
                let (left, right) = (pcs[0].log.clone(), pcs[1].log.clone());
                pcs[0].receive(&right, at);
                pcs[1].receive(&left, at);
            }
        }
    }

    let waiting = |from: usize, to: usize| {
        pcs[from].log.iter().filter(|op| !pcs[to].log.iter().any(|known| known.op_id == op.op_id)).count()
    };
    let views: Vec<View> = (0..2)
        .map(|n| {
            let state = &pcs[n].state;
            View {
                title: &state.task.title,
                priority: state.task.priority,
                deadline: state.task.deadline.map(|day| day.to_string()),
                done: state.task.done,
                waiting: waiting(n, 1 - n),
                clocks: state
                    .clocks
                    .iter()
                    .map(|(field, hlc)| (field.as_str(), (usize::from(hlc.device_id == pcs[1].id), hlc.wall_ms)))
                    .collect(),
            }
        })
        .collect();
    serde_json::to_vec(&views).ok()
}

---
title: Memory Management
category: Operating Systems
---

*Memory management* is how the operating system allocates, tracks, and protects memory. Each process has its own logical address space, which is mapped to physical memory.

A process can occupy one contiguous physical region or several disjoint regions. [[Virtual Memory]] additionally allows parts of its address space to remain outside RAM until needed.

## Memory Abstraction

A *physical address* identifies a location in physical memory. A *logical address* is an address in the memory space presented to a program. In a paged system, logical addresses are usually called virtual addresses.

> When a program is compiled, the compiler doesn't know where the operating system will place it in physical memory. There isn't a fixed physical address range reserved for each program: available memory depends on which other processes are running. Hard-coding physical addresses would tie the program to a particular placement and risk conflicts with other processes.

Logical addresses let the program refer to locations in its own address space without knowing their physical locations. The operating system sets up the mappings, and hardware translates addresses during execution.

For example, address `4096` in process A can refer to a different physical location from address `4096` in process B. Address translation lets both processes use the same logical addresses without overwriting each other's memory.

### Process Memory Layout

A process's address space typically contains the following regions:

| Region | Contents | Typical lifetime |
| --- | --- | --- |
| Text | Executable instructions | Process lifetime |
| Data/BSS | Initialized and zero-initialized global/static variables | Process lifetime |
| Heap | Dynamically allocated objects | Until freed or reclaimed |
| Stack | Function call frames, including parameters and local state | Until the function returns |

These regions have different permissions and growth patterns. Code is usually executable and read-only, while the heap and stacks need writable memory. They are logical regions, so they don't have to occupy contiguous physical memory or correspond to hardware segments.

### Base and Limit Registers

The simplest translation scheme uses a *base register* and a *limit register*. The base is the process's starting physical address, and the limit is the length of its address space.

For base $B$, limit $L$, and logical address $a$, the hardware checks the bounds before adding the base:

$$
0 \leq a < L, \qquad \text{physical address} = B + a
$$

For example, with base `8000` and limit `5000`, logical address `4096` translates to physical address `12096`. Logical address `5000` is out of range. Only the operating system can change the registers.

## Contiguous Memory Allocation

*Contiguous allocation* places the entire process in one contiguous region of physical memory. The operating system assigns a partition large enough to hold its code and data.

### Fixed-Size Partitions

Fixed partitioning divides memory into a fixed collection of partitions, with one process occupying a partition. In the equal-sized version, allocation is straightforward because any free partition large enough for the process is interchangeable.

Unused space inside a partition is called *internal fragmentation*.

The following example shows unused space inside fixed-size partitions:

![Fixed-size partitions](./assets/fixed-size-partitions.excalidraw)

### Variable-Size Partitions

Variable partitioning creates a region sized to the request. The operating system tracks occupied regions and free regions, called *holes*. Allocating from a larger hole splits it; freeing a region allows merging with adjacent holes.

This avoids reserving an oversized partition for each process, but causes *external fragmentation*: free memory is scattered across separate holes.

The following example shows free holes between variable-size partitions:

![Variable-size partitions](./assets/variable-size-partitions.excalidraw)

Common placement policies choose different suitable holes:

| Policy | Hole selected | Trade-off |
| --- | --- | --- |
| First fit | First hole large enough | Can stop searching early |
| Best fit | Smallest hole large enough | Minimizes the immediate remainder, but can leave tiny holes |
| Worst fit | Largest hole | Leaves a large remainder, but consumes the largest available region |

*Coalescing* merges adjacent holes when memory is freed. *Compaction* moves occupied regions to combine separated holes into a larger one. Compaction is more expensive because the contents must be moved and their address mappings updated.

### Buddy Allocation

The *buddy system* manages aligned blocks whose sizes are powers of two. To satisfy a request, it finds the smallest supported block size that can hold it. If necessary, it repeatedly splits a larger free block into equal halves, called *buddies*.

On deallocation, two free buddies of the same size can merge into their parent block. Merging repeats while the parent's buddy is also free. Two adjacent free blocks aren't necessarily buddies: they must be the matching halves of the same parent.

The following example splits a 64-byte block into buddies (address ranges are inclusive):

![Buddy allocation](./assets/buddy-allocation.excalidraw)

The allocated block has 6 bytes of internal fragmentation. When it is freed, blocks `0-15` and `16-31` can merge into `0-31`. That 32-byte block can then merge with its buddy `32-63`, restoring the original 64-byte block. The split block `0-31` must be fully free before that second merge can occur.

The allocator keeps a free list for each block size, making it easy to find a suitable block and return unused halves.

## Paging

*Paging* divides virtual memory into fixed-size *pages* and physical memory into equally sized *page frames*. A process's consecutive virtual pages can map to unrelated physical frames, so a contiguous virtual allocation doesn't require contiguous RAM.

A logical address identifies both the page containing a byte and the byte's position within that page. The *offset* is the number of bytes from the beginning of the page: offset 0 is the first byte, offset 1 is the second byte, and so on.

> For example, with 4-byte pages, page 0 contains logical addresses 0-3, page 1 contains 4-7, and page 3 contains 12-15. Logical address 13 is therefore in page 3 at offset 1, because it is one byte after that page's starting address, 12.

### Page Tables

A *page table* maps each logical page number to a physical frame number. Translation changes which frame contains the byte, but preserves its position within the frame. This works because pages and frames have the same size.

Each process has its own page table. Page 3 in one process can therefore map to a different frame from page 3 in another process, even though both use the same logical address. Threads sharing a process's address space also share its page table.

> Processes can also share a physical frame by mapping it in their respective page tables. For example, several processes can map the same code frame read-only instead of keeping separate physical copies. The shared frame can appear at different logical page numbers in each process.

The operating system creates and updates the page tables. The processor uses them to translate addresses and enforce access permissions.

#### Page Table Entries

A *page table entry* (PTE) holds a mapping and its attributes. Exact fields depend on the architecture, but common information includes:

| Information | Purpose |
| --- | --- |
| Physical frame number | Identifies the physical frame mapped to the page |
| Valid bit | Indicates whether the page belongs to the process's valid address space |
| Present/resident bit | Indicates whether the page is currently mapped to a frame in physical memory |
| Read permission | Allows reading the page's contents as data |
| Write permission | Allows modifying the page's contents |
| Execute permission | Allows the CPU to fetch and execute instructions from the page |
| User/supervisor permission | Restricts access from user mode |
| Accessed bit | Records whether the mapping has been used |
| Dirty bit | Records whether the page has been written |

On x86, accessing a non-present page or violating page permissions raises a *page fault*. The OS resolves legitimate faults and resumes execution; invalid addresses or disallowed accesses result in a *segmentation fault* (`SIGSEGV` on Linux). See [[Virtual Memory]] for fault handling.

> For example, code pages are usually readable and executable, but not writable. Heap and stack pages are usually readable and writable, but not executable.

### Address Translation

For logical address $a$ and page size $P$, the page number is the quotient and the offset is the remainder:

$$
p=\left\lfloor\frac{a}{P}\right\rfloor,\qquad d=a\bmod P
$$

Here, $p$ is the page number and $d$ is the offset, with $0\leq d<P$. Treating the page table as an array, `pageTable[p]` selects the entry for page $p$, and its `frame` field gives the physical frame number:

$$
\text{physical address}=\operatorname{pageTable}[p].\operatorname{frame}\times P+d
$$

The following example translates addresses using 4-byte pages:

![Paging address translation](./assets/paging.excalidraw)

To translate logical address 13 using this page table:

1. Split the address into page number 3 and offset 1.
2. Read `pageTable[3].frame`, which is 5.
3. Find frame 5's starting physical address, $5\times4=20$, then add the offset: $20+1=21$.

The byte at logical address 13 is therefore at physical address 21. It is the second byte of logical page 3 and the second byte of physical frame 5.

### Multi-Level Page Tables

A flat page table needs an entry for every virtual page, including unused ones. With a 32-bit address space, 4 KiB pages, and 4-byte entries, that is $2^{32}/2^{12}\times4=4$ MiB per process just for the table.

*Multi-level page tables* split this table into smaller tables arranged in a hierarchy. In a two-level scheme, a *page directory* points to lower-level page tables, whose entries identify physical frames. If an entire address range is unused, its directory entry can remain empty and no lower-level table needs to be allocated for it.

Split the virtual page number into a directory index $i$ and a page-table index $j$. The within-page offset $d$ stays unchanged:

$$
\text{physical address}=\operatorname{directory}[i].\operatorname{pageTable}[j].\operatorname{frame}\times P+d
$$

With a 64-byte virtual address space and 4-byte pages, each 6-bit address splits into three 2-bit fields:

![Two-level page tables](./assets/multi-level-page-tables.excalidraw)

To translate virtual address 53 (`11 01 01` in binary):

1. Use directory index 3 to locate `PT3`, which covers virtual pages 12–15.
2. Use table index 1 to read `PT3[1].frame`, which is 7. This is virtual page 13 overall.
3. Preserve offset 1: $7\times4+1=29$.

More levels repeat the same idea with more index fields. This saves table memory for sparse address spaces, but a TLB miss may require several dependent lookups.

### Inverted Page Tables

An *inverted page table* keeps one system-wide table indexed by physical frame. Each entry identifies the address space and virtual page mapped to that frame. Its size depends on physical memory rather than the combined virtual address spaces of all processes.

The downside is slower lookup. Given an address-space identifier and virtual page number, the frame number isn't known yet, so the table can't be indexed directly.

> Shared frames need additional metadata to represent multiple virtual mappings. Inverted page tables also differ from reverse-mapping metadata maintained alongside ordinary page tables.

## Segmentation

*Segmentation* divides the logical address space into variable-size regions based on purpose, commonly: code, global data, heap, and stack.

A logical address consists of a *segment identifier* and an offset within that segment. The identifier selects the segment, while the offset counts bytes from its beginning. For example, `(2, 5)` refers to the sixth byte of segment 2; the offset starts at zero independently in each segment.

Each segment occupies one contiguous physical region, but different segments can be placed separately. The process therefore doesn't need one contiguous region large enough for all its code and data.

### Segment Tables

A *segment table* maps each segment identifier to the information needed to locate and protect that segment. A segment-table entry contains the following information in the basic model:

| Information | Purpose |
| --- | --- |
| Base address | Identifies the segment's first physical byte |
| Length | Gives the number of bytes in the segment |
| Access permissions | Control whether the segment can be read, written, or executed |

Different processes can use the same segment identifier with different mappings. They can also share a segment by mapping the same physical region, for example to share read/execute code while keeping writable data separate.

The hardware checks that the segment identifier is valid and the requested access is permitted. Accessing an invalid segment or violating its permissions causes a fault, just as with page-based protection.

> To check whether an offset is within the segment, the hardware compares `offset < limit`, where the limit is the segment's length in bytes.

### Address Translation

For segment identifier $s$ and offset $d$, the offset must fall within the segment's length:

$$
0\leq d<\operatorname{segmentTable}[s].\operatorname{length}
$$

If the bounds and permission checks succeed, add the offset to the segment's physical base address:

$$
\text{physical address}=\operatorname{segmentTable}[s].\operatorname{base}+d
$$

The base is already a byte address, so no multiplication by a page size is needed. The offset selects the same byte within the segment before and after translation.

The following example maps segments into a 64-byte physical address space:

![Segmentation address translation](./assets/segmentation.excalidraw)

To translate logical address `(2, 5)`:

1. Select `segmentTable[2]`, the heap segment's entry, with base 48 and length 16.
2. Check that offset 5 is less than length 16 and that the requested access is permitted.
3. Add the base and offset: $48+5=53$.

The sixth byte of segment 2 is therefore at physical address 53.

### Growing Segments

Each segment can grow independently, but **each segment must still be physically contiguous**. If the adjacent space is occupied, growing a segment may require moving it to a larger hole and updating its base address. Its length must also be updated to make the new offsets accessible.

Variable-size segments can leave holes between occupied regions, causing external fragmentation. [[Memory Management#Segmentation with Paging|Segmentation with paging]] removes the requirement for a contiguous physical region per segment by allocating its pages separately.

## Segmentation with Paging

*Segmentation with paging* retains logical segments but divides each segment into pages. A segment-table entry identifies the segment's page table and bounds; the segment no longer needs one contiguous physical region.

### Segment and Page Tables

In pure segmentation, the segment table stores the physical base address of each segment. With paging, it instead identifies a page table that maps the segment's individual pages to physical frames.

A segment-table entry contains the following information in this model:

| Information | Purpose |
| --- | --- |
| Page-table address | Locates the page table for this segment |
| Page limit | Gives the number of pages in the segment for bounds checking |
| Access permissions | Restrict how the segment can be accessed |

Each page-table entry then supplies a physical frame number and page-level attributes, as per ordinary paging.

### Address Translation

Represent a logical address as segment identifier $s$ and segment-relative byte offset $x$. For page size $P$, split the offset into page number $p$ and within-page offset $d$:

$$
p = \left\lfloor \frac{x}{P} \right\rfloor, \qquad d = x \bmod P
$$

Select `segmentTable[s]` and check that the access is permitted. The hardware checks `pageNumber < pageLimit` before indexing the segment's page table:

$$
0\leq p<\operatorname{segmentTable}[s].\operatorname{pageLimit}
$$

> A page limit checks whole pages, not the exact byte length. Byte-precise bounds require an additional check.

Use the selected segment's `pageTable` field to locate its page table, then index it with $p$. For a usable entry with the required permissions, the physical address is:

$$
\text{physical address}=\operatorname{segmentTable}[s].\operatorname{pageTable}[p].\operatorname{frame}\times P+d
$$

The following example divides the same segments into 8-byte pages:

![Segmentation with paging](./assets/segmentation-with-paging.excalidraw)

To translate logical address `(2, 13)`:

1. Split 13 into page number $\lfloor13/8\rfloor=1$ and within-page offset $13\bmod8=5$.
2. Select `segmentTable[2]`, the heap segment's entry, which has page limit 2 and points to `PT2`.
3. Check that page number 1 is less than page limit 2 and that the requested access is permitted.
4. Read `PT2[1].frame`, which is 7, then calculate $7\times8+5=61$.

The fourteenth byte of the heap segment is therefore at physical address 61.

### Growing Segments

Segments can now grow by adding pages without finding a larger contiguous physical region. Growing within an existing final page doesn't change the page limit; growing beyond it requires additional page mappings and a larger page limit.

## Hardware Address Translation

### Memory Management Unit

The *memory management unit* (MMU) is processor hardware that translates virtual addresses and checks access permissions. Each CPU core typically has its own MMU, so cores can use different page-table contexts. If an access can't complete using the current mapping or permissions, it raises a fault for the OS to handle. Page tables are data structures in memory; the MMU reads and interprets them.

The active page-table root is selected through a privileged register, often called the *page-table base register* (PTBR). Switching to a different address space changes the active page-table context, without copying the process's memory.

### Translation Lookaside Buffers

A *translation lookaside buffer* (TLB) is a hardware cache of virtual-page-to-physical-frame translations and access permissions used by the MMU. It avoids walking the page tables for every memory access. The TLB **caches translations, not the contents of a page**.

Modern CPUs commonly split the first-level TLB into an *instruction TLB* (iTLB) for instruction fetches and a *data TLB* (dTLB) for loads and stores. This lets instruction fetches and data accesses look up translations in parallel, reducing contention. It also prevents data accesses from evicting instruction translations from the iTLB.

#### Hits and Misses

On a TLB hit, the hardware uses the cached frame number and checks the cached permissions. On a TLB miss, a processor walks the page tables and caches the translation for later accesses.

Assume a resident page, a single-level page table, a 1 ns TLB lookup, and 50 ns memory accesses (ignoring CPU caches and overlap):

```mermaid
flowchart LR
    Address["Virtual address: page p, offset d"] --> TLB{"TLB lookup: 1 ns<br/>Hit for page p?"}
    TLB -->|Hit: cached frame| Physical["Physical address = frame * pageSize + d"]
    TLB -->|Miss| Walk["Read pageTable[p]: 50 ns<br/>Cache the translation"]
    Walk --> Physical
    Physical --> Access["Access data in memory: 50 ns"]
```

The hit path takes $1+50=51$ ns. The miss path takes $1+50+50=101$ ns because it needs an extra memory access for the page-table entry.

> A TLB miss doesn't necessarily require a DRAM access. Page-table entries may already be in CPU data caches or paging-structure caches.

The same idea applies to segmentation with paging: the TLB caches the resulting page-to-frame translations, avoiding repeated page-table lookups. Segment bounds and permissions must still be enforced.

#### Context Switches

Different processes can use the same page number for different physical frames. Reusing the previous process's translation could therefore access the wrong memory. Without address-space tags, switching between address spaces requires flushing the previous process's TLB entries.

After a flush, initial accesses encounter TLB misses and must walk the page tables to repopulate the TLB. Once a page's translation is cached, subsequent accesses to that page can hit until the entry is evicted or invalidated. This warm-up cost is one reason context switching is expensive.

> In modern systems, *address-space tags* such as [x86 PCIDs](https://docs.kernel.org/arch/x86/pti.html#overhead), can preserve entries from several address spaces across switches. Entries must still be invalidated when their mappings become stale or a tag is reused for a different address space. Switching between threads in the same address space doesn't inherently require a flush.

#### TLB Shootdowns

Changing a mapping can also require invalidating cached translations. A *TLB shootdown* coordinates invalidation on other CPU cores that might still hold the old translation, for example after unmapping a page or changing its permissions.

### CPU Caches

CPU caches such as L1 and L2 hold copies of instructions and data. They differ from the TLB, which caches address translations.

The cache lookup key can come from either kind of address:

- Physical address: use the address obtained after translation by the MMU.
- Virtual address: use the program's address directly, allowing lookup to start without waiting for translation.

Using a virtual address can save translation time on the cache lookup. Some caches still need the physical address to confirm a hit, and access permissions must still be enforced.
